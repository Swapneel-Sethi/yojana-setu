import { hasGeminiKey } from "@/lib/gemini";
import { SCHEMES } from "@/lib/schemes";

export async function GET() {
  return Response.json({
    status: "ok",
    service: "Yojana Setu",
    schemesIndexed: SCHEMES.length,
    llmConfigured: hasGeminiKey(),
    timestamp: new Date().toISOString(),
  });
}
