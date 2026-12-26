import { callGemini, hasGeminiKey, type GeminiContent, type GeminiPart } from "./gemini";
import { evaluateAll, evaluateScheme } from "./rules";
import { SCHEME_BY_ID, SCHEMES } from "./schemes";
import type { AgentResponse, EligibilityResult, Profile, TraceEvent } from "./types";

type Emit = (event: TraceEvent) => void;

function safeIds(value: unknown): string[] {
  const list = Array.isArray(value) ? value : [];
  return Array.from(
    new Set(
      list
        .filter((id): id is string => typeof id === "string")
        .map((id) => id.trim())
        .filter((id) => SCHEME_BY_ID.has(id))
    )
  ).slice(0, 10);
}

function defaultSummary(profile: Profile, matches: EligibilityResult[]): string {
  const good = matches.filter((m) => m.status !== "not-eligible");
  if (!good.length) {
    return `No strong matches for ${profile.name} based on these rules. Try updating income, occupation, or family details, then verify current criteria on official portals.`;
  }
  const top = good[0];
  const other = good.length > 1 ? ` Plus ${good.length - 1} more worth checking.` : "";
  return `${profile.name} qualifies most strongly for ${top.schemeName} (${top.benefit}, ${top.score}% rule match).${other} Rules change; confirm current criteria on each official portal before applying.`;
}

export async function runAgent(profile: Profile, emit: Emit): Promise<AgentResponse> {
  const started = Date.now();
  let step = 0;
  const toolsUsed: string[] = [];
  const evaluated = new Map<string, EligibilityResult>();
  const citations = new Map<string, { schemeName: string; url: string; label: string }>();
  let provider = hasGeminiKey() ? "Gemini 2.5 Flash + deterministic rules" : "Deterministic rules (offline mode)";

  const event = (type: TraceEvent["type"], label: string, detail: string, extra: Partial<TraceEvent> = {}) => {
    emit({ type, step: ++step, label, detail, elapsedMs: Date.now() - started, ...extra });
  };

  const ranked = evaluateAll(profile);

  async function executeTool(name: string, args: Record<string, unknown>): Promise<Record<string, unknown>> {
    toolsUsed.push(name);
    event("tool_start", name, "Tool invoked", { tool: name, args });
    const t0 = Date.now();
    let output: Record<string, unknown>;

    switch (name) {
      case "search_schemes": {
        const query = typeof args.query === "string" ? args.query.toLowerCase() : "";
        const domain = typeof args.domain === "string" ? args.domain.toLowerCase() : "";
        const level = args.level === "Central" || args.level === "State" ? args.level : undefined;
        const limit = Math.min(Math.max(Number(args.limit) || 8, 1), 12);
        const hits = SCHEMES.filter((s) => {
          if (level && s.level !== level) return false;
          const hay = `${s.name} ${s.domain} ${s.description} ${s.tags.join(" ")}`.toLowerCase();
          return (!query || hay.includes(query)) && (!domain || hay.includes(domain));
        }).slice(0, limit);
        output = {
          count: hits.length,
          schemes: hits.map((s) => ({ id: s.id, name: s.shortName, benefit: s.benefit, officialUrl: s.officialUrl })),
        };
        break;
      }
      case "evaluate_eligibility": {
        const ids = safeIds(args.schemeIds);
        const results = ids.map((id) => evaluateScheme(profile, SCHEME_BY_ID.get(id)!));
        results.forEach((r) => evaluated.set(r.schemeId, r));
        output = {
          count: results.length,
          results: results.map((r) => ({
            schemeId: r.schemeId,
            schemeName: r.schemeName,
            status: r.status,
            score: r.score,
            passed: r.passed,
            failed: r.failed,
            unknown: r.unknown,
            benefit: r.benefit,
            checks: r.checks.map((c) => `${c.status}: ${c.label}`),
          })),
        };
        break;
      }
      case "estimate_benefit": {
        const ids = safeIds(args.schemeIds);
        output = {
          benefits: ids.map((id) => {
            const s = SCHEME_BY_ID.get(id)!;
            return { schemeId: id, schemeName: s.shortName, benefit: s.benefit, indicativeAmountInr: s.benefitAmountInr ?? null };
          }),
        };
        break;
      }
      case "build_document_checklist": {
        const ids = safeIds(args.schemeIds);
        output = {
          checklists: ids.map((id) => {
            const r = evaluated.get(id) ?? evaluateScheme(profile, SCHEME_BY_ID.get(id)!);
            evaluated.set(id, r);
            return { schemeId: id, schemeName: SCHEME_BY_ID.get(id)!.shortName, documents: r.documents, missing: r.missingDocuments };
          }),
        };
        break;
      }
      case "draft_application": {
        const id = typeof args.schemeId === "string" && SCHEME_BY_ID.has(args.schemeId) ? args.schemeId : "";
        if (!id) {
          output = { error: "Unknown schemeId" };
        } else {
          const s = SCHEME_BY_ID.get(id)!;
          output = { schemeId: id, schemeName: s.shortName, officialUrl: s.officialUrl, steps: s.applicationSteps };
        }
        break;
      }
      case "verify_sources": {
        const ids = safeIds(args.schemeIds);
        ids.forEach((id) => {
          const s = SCHEME_BY_ID.get(id)!;
          citations.set(id, { schemeName: s.shortName, url: s.officialUrl, label: s.officialSource });
        });
        output = {
          verified: ids.map((id) => SCHEME_BY_ID.get(id)!.officialSource),
          note: "Curated reference rules. Confirm current eligibility, income caps, and deadlines on the official portal before applying.",
        };
        break;
      }
      default:
        output = { error: `Unknown tool ${name}` };
    }

    event("tool_result", `${name} completed`, `${Date.now() - t0}ms`, { tool: name, result: output });
    return output;
  }

  event("status", "Agent booted", `Profile: ${profile.name}, ${profile.state}. ${SCHEMES.length} schemes indexed.`);
  event("plan", "Autonomous plan", "Discover schemes -> evaluate rules -> gather documents -> draft applications -> verify sources.");

  let summary = "";
  let nextSteps: string[] = [];

  if (hasGeminiKey()) {
    const contents: GeminiContent[] = [
      {
        role: "user",
        parts: [
          {
            text: `Applicant profile (JSON): ${JSON.stringify(profile)}\n\nChoose relevant schemes using search_schemes, then evaluate and prepare an action plan. Only use tool-returned facts.`,
          },
        ],
      },
    ];

    try {
      for (let turn = 0; turn < 4; turn++) {
        const parts = await callGemini(contents, { allowTools: true });
        contents.push({ role: "model", parts });
        const calls = parts.filter((p) => p.functionCall);
        if (!calls.length) break;

        const responses: GeminiPart[] = [];
        for (const part of calls) {
          const call = part.functionCall!;
          const args = call.args && typeof call.args === "object" ? call.args : {};
          const result = await executeTool(call.name, args);
          responses.push({
            functionResponse: {
              name: call.name,
              response: result,
              ...(call.id ? { id: call.id } : {}),
            },
          });
        }
        contents.push({ role: "user", parts: responses });
        if (calls.some((c) => c.functionCall?.name === "verify_sources")) break;
      }

      event("status", "Reasoning complete", "Synthesising cited action plan.");
      const matchedIds = Array.from(evaluated.keys());
      const finalParts = await callGemini(
        [
          ...contents,
          {
            role: "user",
            parts: [
              {
                text: `Produce the final response as JSON with keys "summary" (2 sentences max) and "nextSteps" (array of 3 short strings). Use only facts from tool results for scheme IDs ${JSON.stringify(matchedIds)}. Mention that rules must be verified on official portals.`,
              },
            ],
          },
        ],
        { allowTools: false, jsonMode: true }
      );
      const rawText = finalParts
        .map((p) => p.text ?? "")
        .join("")
        .replace(/^```(?:json)?\s*/i, "")
        .replace(/\s*```$/, "")
        .trim();
      const jsonText = rawText.match(/\{[\s\S]*\}/)?.[0] ?? rawText;
      const parsed = JSON.parse(jsonText) as {
        summary?: unknown;
        nextSteps?: unknown;
      };
      if (typeof parsed.summary === "string") summary = parsed.summary.trim();
      if (Array.isArray(parsed.nextSteps)) {
        nextSteps = parsed.nextSteps.filter((s): s is string => typeof s === "string").slice(0, 4);
      }
    } catch (err) {
      provider = "Deterministic rules (Gemini fallback)";
      event("status", "Gemini unavailable", "Continuing with deterministic tool loop.");
      console.error("Gemini agent error:", err instanceof Error ? err.message : err);
    }
  } else {
    event("status", "Offline mode", "No GEMINI_API_KEY; running deterministic tool loop.");
  }

  if (toolsUsed.length === 0) {
    const query = profile.occupation === "farmer" ? "farmer" : profile.isStudent ? "scholarship" : profile.hasBusiness ? "business" : "";
    await executeTool("search_schemes", { query, limit: 8 });
  }
  if (evaluated.size === 0) {
    await executeTool("evaluate_eligibility", { schemeIds: ranked.slice(0, 6).map((r) => r.schemeId) });
  }
  const candidates = Array.from(
    new Map(
      [...ranked.filter((r) => r.status === "eligible"), ...ranked.slice(0, 4)].map((r) => [r.schemeId, r])
    ).values()
  ).slice(0, 10);
  const missingTop = candidates
    .filter((r) => !evaluated.has(r.schemeId))
    .map((r) => r.schemeId);
  if (missingTop.length) {
    await executeTool("evaluate_eligibility", { schemeIds: missingTop });
  }
  if (!toolsUsed.includes("verify_sources")) {
    await executeTool("verify_sources", {
      schemeIds: ranked.filter((r) => r.status !== "not-eligible").slice(0, 4).map((r) => r.schemeId),
    });
  }
  if (!nextSteps.length) {
    await executeTool("build_document_checklist", {
      schemeIds: Array.from(evaluated.keys()).slice(0, 3),
    });
    const top = ranked.find((r) => evaluated.has(r.schemeId) && r.status !== "not-eligible");
    if (top) await executeTool("draft_application", { schemeId: top.schemeId });
  }

  const matches = Array.from(evaluated.values()).sort(
    (a, b) =>
      ({ eligible: 0, "likely-eligible": 1, "not-eligible": 2 }[a.status] -
        { eligible: 0, "likely-eligible": 1, "not-eligible": 2 }[b.status]) ||
      b.score - a.score ||
      b.benefitAmountInr - a.benefitAmountInr
  );
  const good = matches.filter((m) => m.status !== "not-eligible");
  if (!summary) summary = defaultSummary(profile, good);
  if (!nextSteps.length) {
    nextSteps = [
      good[0] ? `Start with ${good[0].schemeName}: gather ${good[0].documents.slice(0, 2).join(" and ")}.` : "Update your profile details and re-run the agent.",
      "Verify current eligibility and deadlines on the official portal links below.",
      "Track each application ID and keep digital copies of all uploaded documents.",
    ];
  }
  if (citations.size === 0) {
    matches.slice(0, 4).forEach((m) => {
      const s = SCHEME_BY_ID.get(m.schemeId)!;
      citations.set(m.schemeId, { schemeName: s.shortName, url: s.officialUrl, label: s.officialSource });
    });
  }

  event("final", "Action plan ready", `${good.length} matching schemes, ${toolsUsed.length} tool calls.`);
  return {
    profile,
    matches,
    summary,
    nextSteps,
    citations: Array.from(citations.values()),
    toolsUsed: Array.from(new Set(toolsUsed)),
    provider,
    elapsedMs: Date.now() - started,
    trace: [],
  };
}
