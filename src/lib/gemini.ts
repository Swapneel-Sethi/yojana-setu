const MODELS = [process.env.GEMINI_MODEL || "gemini-2.5-flash", "gemini-2.5-flash-lite"];

export interface GeminiPart {
  text?: string;
  functionCall?: { name: string; args?: Record<string, unknown>; id?: string };
  functionResponse?: { name: string; response: Record<string, unknown>; id?: string };
  thoughtSignature?: string;
}

export interface GeminiContent {
  role: "user" | "model";
  parts: GeminiPart[];
}

export const SYSTEM_INSTRUCTION = `You are Yojana Setu, an autonomous AI agent that helps Indian citizens find and apply for public welfare schemes.

Rules you MUST follow:
1. You have tools. Use them to discover schemes, evaluate eligibility, estimate benefits, build document checklists, draft application steps, and verify sources. Do not answer from memory about scheme rules or benefits.
2. Never invent scheme names, income caps, benefit amounts, or official URLs. Only use data returned by tools.
3. Run this sequence autonomously: first search_schemes, then evaluate_eligibility on the strongest candidates, then build_document_checklist and draft_application for the top matches, then verify_sources.
4. Treat the applicant profile as facts provided by the user; do not assume unstated fields.
5. When you finish, call verify_sources and then stop calling tools so the orchestrator can produce the final answer.
6. Be concise, practical, and honest about uncertainty. Always note that rules must be confirmed on the official portal before applying.`;

export const TOOL_DECLARATIONS = [
  {
    name: "search_schemes",
    description: "Search the curated scheme catalogue by keyword, domain, or level. Returns scheme IDs, names, benefits, and official URLs.",
    parameters: {
      type: "OBJECT",
      properties: {
        query: { type: "STRING", description: "Keyword such as farmer, health, housing, girl-child, scholarship, pension, business, worker" },
        domain: { type: "STRING", description: "Optional domain keyword" },
        level: { type: "STRING", enum: ["Central", "State"] },
        limit: { type: "NUMBER", description: "Maximum results, default 8" },
      },
    },
  },
  {
    name: "evaluate_eligibility",
    description: "Deterministically evaluate the applicant profile against specific schemes using published rule checks.",
    parameters: {
      type: "OBJECT",
      properties: {
        schemeIds: { type: "ARRAY", items: { type: "STRING" }, description: "Scheme IDs returned by search_schemes" },
      },
      required: ["schemeIds"],
    },
  },
  {
    name: "estimate_benefit",
    description: "Return the documented benefit and indicative amount for given scheme IDs.",
    parameters: {
      type: "OBJECT",
      properties: {
        schemeIds: { type: "ARRAY", items: { type: "STRING" } },
      },
      required: ["schemeIds"],
    },
  },
  {
    name: "build_document_checklist",
    description: "Return required documents and profile-specific missing documents for given scheme IDs.",
    parameters: {
      type: "OBJECT",
      properties: {
        schemeIds: { type: "ARRAY", items: { type: "STRING" } },
      },
      required: ["schemeIds"],
    },
  },
  {
    name: "draft_application",
    description: "Return the step-by-step official application process and portal link for one scheme.",
    parameters: {
      type: "OBJECT",
      properties: {
        schemeId: { type: "STRING" },
      },
      required: ["schemeId"],
    },
  },
  {
    name: "verify_sources",
    description: "Return official source citations and verification notes for given scheme IDs. Call this once before finishing.",
    parameters: {
      type: "OBJECT",
      properties: {
        schemeIds: { type: "ARRAY", items: { type: "STRING" } },
      },
      required: ["schemeIds"],
    },
  },
];

export function hasGeminiKey(): boolean {
  return Boolean(process.env.GEMINI_API_KEY);
}

export async function callGemini(
  contents: GeminiContent[],
  options: { allowTools: boolean; jsonMode?: boolean } = { allowTools: true }
): Promise<GeminiPart[]> {
  const key = process.env.GEMINI_API_KEY;
  if (!key) throw new Error("GEMINI_API_KEY missing");

  const body: Record<string, unknown> = {
    systemInstruction: { parts: [{ text: SYSTEM_INSTRUCTION }] },
    contents,
    generationConfig: options.jsonMode
      ? { temperature: 0.2, maxOutputTokens: 1024, responseMimeType: "application/json" }
      : { temperature: 0.2, maxOutputTokens: 2048 },
  };
  if (options.allowTools) body.tools = [{ functionDeclarations: TOOL_DECLARATIONS }];

  let lastError = "Gemini unavailable";
  for (const model of MODELS) {
    const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${encodeURIComponent(key)}`;
    for (let attempt = 0; attempt < 2; attempt++) {
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 20_000);
      try {
        const res = await fetch(endpoint, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(body),
          signal: controller.signal,
          cache: "no-store",
        });
        if (res.status === 429 && attempt === 0) {
          await new Promise((r) => setTimeout(r, 700));
          continue;
        }
        if (!res.ok) {
          const detail = (await res.text()).slice(0, 160);
          lastError = `Gemini ${model} HTTP ${res.status}: ${detail}`;
          if (res.status === 429) break;
          throw new Error(lastError);
        }
        const data = (await res.json()) as {
          candidates?: { content?: { parts?: GeminiPart[] } }[];
        };
        const parts = data.candidates?.[0]?.content?.parts;
        if (!parts?.length) throw new Error("Gemini returned no content");
        return parts;
      } catch (err) {
        lastError = err instanceof Error ? err.message : String(err);
      } finally {
        clearTimeout(timeout);
      }
    }
  }
  throw new Error(lastError);
}
