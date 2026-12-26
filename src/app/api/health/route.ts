import { hasLlmKey } from "@/lib/llm";
import { SCHEMES } from "@/lib/schemes";

export async function GET() {
  return Response.json({
    status: "ok",
    service: "Yojana Setu",
    schemesIndexed: SCHEMES.length,
    llmProvider: "xKiro",
    llmConfigured: hasLlmKey(),
    timestamp: new Date().toISOString(),
  });
}
