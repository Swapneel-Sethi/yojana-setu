const BASE_URL = (process.env.XKIRO_BASE_URL || "https://xkiro.com/v1").replace(/\/$/, "");
const MODELS = [
  process.env.XKIRO_MODEL || "cohere/command-a-plus",
  "cohere/command-a",
  "sensenova/sensenova-6.8-flash-lite",
];

export interface ToolCall {
  id: string;
  type: "function";
  function: { name: string; arguments: string };
}

export interface LlmMessage {
  role: "system" | "user" | "assistant" | "tool";
  content: string | null;
  tool_calls?: ToolCall[];
  tool_call_id?: string;
}

export const SYSTEM_INSTRUCTION = `You are Yojana Setu, an autonomous AI agent that helps Indian citizens find and apply for public welfare schemes.

Rules you MUST follow:
1. You have tools. Use them to discover schemes, evaluate eligibility, estimate benefits, build document checklists, draft application steps, and verify sources. Never state scheme rules or benefits from memory.
2. Never invent scheme names, income caps, benefit amounts, or official URLs. Only use data returned by tools.
3. Run this sequence autonomously: first search_schemes, then evaluate_eligibility on the strongest candidates, then build_document_checklist and draft_application for the top matches, then verify_sources.
4. Treat the applicant profile as facts provided by the user; do not assume unstated fields.
5. Call verify_sources once before finishing, then stop calling tools.
6. Never describe a scheme with UNKNOWN rule checks as fully eligible. When missingInfo is returned, include the most important follow-up question in nextSteps.
7. Each rule check has an ID and source. Be concise, practical, and honest about uncertainty. Always note that rules must be confirmed on official portals.`;

export const TOOLS = [
  {
    type: "function",
    function: {
      name: "search_schemes",
      description: "Search the curated scheme catalogue by keyword, domain, or level. Returns scheme IDs, names, benefits, and official URLs.",
      parameters: {
        type: "object",
        properties: {
          query: { type: "string", description: "Keyword such as farmer, health, housing, girl-child, scholarship, pension, business, worker" },
          domain: { type: "string", description: "Optional domain keyword" },
          level: { type: "string", enum: ["Central", "State"] },
          limit: { type: "number", description: "Maximum results, default 8" },
        },
      },
    },
  },
  {
    type: "function",
    function: {
      name: "evaluate_eligibility",
      description: "Deterministically evaluate the applicant profile against specific schemes using published rule checks.",
      parameters: {
        type: "object",
        properties: {
          schemeIds: { type: "array", items: { type: "string" }, description: "Scheme IDs returned by search_schemes" },
        },
        required: ["schemeIds"],
      },
    },
  },
  {
    type: "function",
    function: {
      name: "estimate_benefit",
      description: "Return the documented benefit and indicative amount for given scheme IDs.",
      parameters: {
        type: "object",
        properties: {
          schemeIds: { type: "array", items: { type: "string" } },
        },
        required: ["schemeIds"],
      },
    },
  },
  {
    type: "function",
    function: {
      name: "build_document_checklist",
      description: "Return required documents and profile-specific missing documents for given scheme IDs.",
      parameters: {
        type: "object",
        properties: {
          schemeIds: { type: "array", items: { type: "string" } },
        },
        required: ["schemeIds"],
      },
    },
  },
  {
    type: "function",
    function: {
      name: "draft_application",
      description: "Return the step-by-step official application process and portal link for one scheme.",
      parameters: {
        type: "object",
        properties: {
          schemeId: { type: "string" },
        },
        required: ["schemeId"],
      },
    },
  },
  {
    type: "function",
    function: {
      name: "verify_sources",
      description: "Return official source citations and verification notes for given scheme IDs. Call once before finishing.",
      parameters: {
        type: "object",
        properties: {
          schemeIds: { type: "array", items: { type: "string" } },
        },
        required: ["schemeIds"],
      },
    },
  },
];

export function hasLlmKey(): boolean {
  return Boolean(process.env.XKIRO_API_KEY);
}

// Some gateway models wrap tool string values in <value#...> markers; strip defensively.
function cleanValue(value: unknown): unknown {
  if (typeof value === "string") {
    return value.replace(/<\/?value#[a-f0-9]+>/gi, "").trim().slice(0, 200);
  }
  if (Array.isArray(value)) return value.map(cleanValue).slice(0, 20);
  if (value && typeof value === "object") {
    return Object.fromEntries(
      Object.entries(value as Record<string, unknown>).map(([k, v]) => [k, cleanValue(v)])
    );
  }
  return value;
}

export function sanitizeArgs(raw: string): Record<string, unknown> {
  try {
    const parsed = JSON.parse(raw || "{}") as unknown;
    return parsed && typeof parsed === "object" && !Array.isArray(parsed)
      ? (cleanValue(parsed) as Record<string, unknown>)
      : {};
  } catch {
    return {};
  }
}

export async function callLlm(
  messages: LlmMessage[],
  options: { allowTools: boolean; jsonMode?: boolean } = { allowTools: true }
): Promise<LlmMessage> {
  const key = process.env.XKIRO_API_KEY;
  if (!key) throw new Error("XKIRO_API_KEY missing");

  let lastError = "xKiro unavailable";
  for (const model of MODELS) {
    const body: Record<string, unknown> = {
      model,
      messages,
      temperature: 0,
      max_tokens: options.jsonMode ? 1024 : 2048,
    };
    if (options.allowTools) body.tools = TOOLS;
    if (options.jsonMode) body.response_format = { type: "json_object" };

    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 12_000);
    try {
      const res = await fetch(`${BASE_URL}/chat/completions`, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${key}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify(body),
        signal: controller.signal,
        cache: "no-store",
      });
      if (!res.ok) {
        lastError = `xKiro ${model} HTTP ${res.status}: ${(await res.text()).slice(0, 160)}`;
        continue;
      }
      const data = (await res.json()) as { choices?: { message?: LlmMessage }[] };
      const message = data.choices?.[0]?.message;
      if (!message) throw new Error("xKiro returned no message");
      if (options.jsonMode && !message.content?.trim()) {
        throw new Error(`xKiro ${model} returned empty JSON content`);
      }
      return message;
    } catch (err) {
      lastError = err instanceof Error ? err.message : String(err);
    } finally {
      clearTimeout(timeout);
    }
  }
  throw new Error(lastError);
}
