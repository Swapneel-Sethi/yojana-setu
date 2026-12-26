import { runAgent } from "@/lib/agent";
import { parseProfile } from "@/lib/rules";
import type { TraceEvent } from "@/lib/types";

export const maxDuration = 60;

export async function POST(request: Request) {
  let profile;
  try {
    const body = (await request.json()) as { profile?: unknown };
    profile = parseProfile(body?.profile);
  } catch {
    return Response.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const encoder = new TextEncoder();
  const stream = new ReadableStream({
    async start(controller) {
      const trace: TraceEvent[] = [];
      let closed = false;
      const send = (payload: unknown) => {
        if (closed) return;
        try {
          controller.enqueue(encoder.encode(`${JSON.stringify(payload)}\n`));
        } catch {
          closed = true;
        }
      };
      const emit = (event: TraceEvent) => {
        trace.push(event);
        send({ event });
      };

      try {
        const result = await runAgent(profile, emit);
        send({ done: true, result: { ...result, trace } });
      } catch (err) {
        const message = err instanceof Error ? err.message : "Agent failed";
        console.error("Agent route error:", message);
        emit({
          type: "error",
          step: trace.length + 1,
          label: "Agent error",
          detail: message,
          elapsedMs: 0,
        });
        send({ done: true, error: message });
      } finally {
        if (!closed) {
          closed = true;
          try {
            controller.close();
          } catch {
            // stream already cancelled by client
          }
        }
      }
    },
  });

  return new Response(stream, {
    headers: {
      "Content-Type": "application/x-ndjson; charset=utf-8",
      "Cache-Control": "no-store",
      "X-Accel-Buffering": "no",
    },
  });
}
