"use client";

import { useEffect, useRef } from "react";
import type { AgentResponse, TraceEvent } from "@/lib/types";

interface Props {
  trace: TraceEvent[];
  running: boolean;
  result: AgentResponse | null;
  error: string | null;
}

const PIPELINE = [
  "Discover schemes in the indexed catalogue",
  "Evaluate published eligibility rules",
  "Estimate benefits and assemble documents",
  "Draft official application steps",
  "Verify sources before answering",
];

function eventStyle(type: TraceEvent["type"]) {
  switch (type) {
    case "tool_result":
      return { dot: "bg-[#a7d7c5]", tag: "RESULT" };
    case "tool_start":
      return { dot: "bg-coral live-dot", tag: "TOOL" };
    case "plan":
      return { dot: "bg-white", tag: "PLAN" };
    case "final":
      return { dot: "bg-[#a7d7c5]", tag: "DONE" };
    case "error":
      return { dot: "bg-coral", tag: "ERROR" };
    default:
      return { dot: "bg-muted", tag: "STEP" };
  }
}

export default function AgentConsole({ trace, running, result, error }: Props) {
  const traceRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = traceRef.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [trace.length]);

  return (
    <section aria-label="Agent execution console" className="agent-console-card relative overflow-hidden flex flex-col gap-6">
      <div aria-hidden className={`absolute inset-x-0 top-0 h-0.5 ${running ? "bg-coral" : "bg-transparent"}`} />
      <div className="flex flex-wrap items-start justify-between gap-4 border-b border-white/15 pb-5">
        <div>
          <p className="mono-label text-[11px] text-white/55">02 / Execution console</p>
          <h2 className="feature-heading text-white mt-2">Watch the agent work.</h2>
          <p className="text-sm text-white/60 mt-1">Every tool call, input and output, in sequence.</p>
        </div>
        <div className="flex items-center gap-2">
          {running ? (
            <span className="chip-dark">
              <span className="h-1.5 w-1.5 rounded-full bg-coral animate-pulse" />
              Running
            </span>
          ) : result ? (
            <span className="chip-dark">{result.toolsUsed.length} tools · {(result.elapsedMs / 1000).toFixed(1)}s</span>
          ) : (
            <span className="chip-dark">Idle</span>
          )}
        </div>
      </div>

      {trace.length === 0 && !running && (
        <div className="py-2">
          <p className="mono-label text-[11px] text-white/55 mb-5">Autonomous loop</p>
          <ol>
            {PIPELINE.map((item, i) => (
              <li key={item} className="flex items-start gap-4 border-t border-white/15 py-3.5 text-sm text-white/75">
                <span className="mono-label text-[11px] text-coral-soft w-6 shrink-0">0{i + 1}</span>
                <span>{item}</span>
              </li>
            ))}
          </ol>
        </div>
      )}

      <div ref={traceRef} aria-live="polite" aria-atomic="false" className="space-y-0 max-h-[430px] overflow-y-auto pr-1">
        {trace.map((e) => {
          const style = eventStyle(e.type);
          return (
            <div key={e.step} className="trace-enter border-t border-white/15 py-3.5 first:border-t-0">
              <div className="flex items-start gap-3">
                <span className={`mt-1.5 h-1.5 w-1.5 rounded-full shrink-0 ${style.dot}`} />
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-3">
                    <span className="mono-label text-[10px] text-white/55">{style.tag}</span>
                    <span className="text-sm font-medium text-white truncate">{e.label}</span>
                    <span className="mono-label text-[10px] text-white/60 ml-auto">{e.elapsedMs}ms</span>
                  </div>
                  <p className="text-[13px] text-white/60 mt-1 leading-relaxed">{e.detail}</p>
                  {Boolean(e.args || e.result) && (
                    <details className="mt-2">
                      <summary className="text-[12px] text-white/80 underline underline-offset-3 cursor-pointer select-none">
                        Inspect tool I/O
                      </summary>
                      <pre className="mt-2 max-h-40 overflow-auto rounded-sm bg-black/50 border border-white/15 text-white/80 p-3 font-mono text-[10px] leading-relaxed whitespace-pre-wrap break-all">
                        {JSON.stringify({ args: e.args, result: e.result }, null, 2)}
                      </pre>
                    </details>
                  )}
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {error && (
        <div role="alert" className="border border-coral-soft/50 bg-black/40 px-4 py-3 text-sm text-coral-soft">
          <strong>Agent error:</strong> {error}
        </div>
      )}

      {result && (
        <div className="border-t border-white/20 pt-6 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h3 className="feature-heading text-white">Agent verdict</h3>
            <span className="chip-dark text-[10px]">{result.provider}</span>
          </div>
          <p className="body-large text-white/90 leading-relaxed">{result.summary}</p>
          <div>
            <p className="mono-label text-[11px] text-white/55 mb-3">Recommended next steps</p>
            <ol>
              {result.nextSteps.map((step, i) => (
                <li key={i} className="flex gap-3 border-t border-white/15 py-3 text-sm text-white/80 leading-relaxed">
                  <span className="mono-label text-[11px] text-coral-soft shrink-0">0{i + 1}</span>
                  <span>{step}</span>
                </li>
              ))}
            </ol>
          </div>
          {result.questions.length > 0 && (
            <div>
              <p className="mono-label text-[11px] text-white/55 mb-3">Open questions to verify ({result.questions.length})</p>
              <ul className="border-t border-white/15">
                {result.questions.map((q, i) => (
                  <li key={i} className="flex gap-3 border-b border-white/15 py-2.5 text-sm text-white/80 leading-relaxed">
                    <span className="mono-label text-[11px] text-coral-soft shrink-0">Q{i + 1}</span>
                    <span>{q}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}
          <div>
            <p className="mono-label text-[11px] text-white/55 mb-3">Official sources cited</p>
            <div className="flex flex-wrap gap-2">
              {result.citations.map((c) => (
                <a
                  key={c.url}
                  href={c.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn-pill-outline-dark"
                  title={c.verifiedOn ? `Rules verified ${c.verifiedOn}` : undefined}
                >
                  {c.schemeName} ↗
                </a>
              ))}
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
