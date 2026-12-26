"use client";

import type { AgentResponse, TraceEvent } from "@/lib/types";

interface Props {
  trace: TraceEvent[];
  running: boolean;
  result: AgentResponse | null;
  error: string | null;
}

const PIPELINE = [
  "Discover schemes in curated catalogue",
  "Evaluate published eligibility rules",
  "Estimate benefits and gather documents",
  "Draft official application steps",
  "Verify sources and cite portals",
];

function eventStyle(type: TraceEvent["type"]) {
  switch (type) {
    case "tool_result":
      return { dot: "bg-sage", badge: "bg-sage-soft text-sage border-[#c8e2d4]", tag: "RESULT" };
    case "tool_start":
      return { dot: "bg-saffron-fill live-dot", badge: "bg-[#fcf0e6] text-saffron border-[#f2d6c0]", tag: "TOOL" };
    case "plan":
      return { dot: "bg-indigo", badge: "bg-indigo-soft text-indigo border-[#d2dcf5]", tag: "PLAN" };
    case "final":
      return { dot: "bg-sage", badge: "bg-sage-soft text-sage border-[#c8e2d4]", tag: "DONE" };
    case "error":
      return { dot: "bg-rose", badge: "bg-rose-soft text-rose border-[#f0cdd5]", tag: "ERROR" };
    default:
      return { dot: "bg-muted", badge: "bg-paper text-muted border-line", tag: "STEP" };
  }
}

export default function AgentConsole({ trace, running, result, error }: Props) {
  return (
    <section aria-label="Agent execution console" className="card p-4 sm:p-5 flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="text-sm font-bold tracking-wide uppercase text-indigo">2 · Agent Console</h2>
          <p className="text-xs text-muted mt-0.5">Live multi-step tool trajectory</p>
        </div>
        <div className="flex items-center gap-2">
          {running ? (
            <span className="chip bg-[#fcf0e6] text-saffron border-[#f2d6c0]">
              <span className="h-1.5 w-1.5 rounded-full bg-saffron-fill animate-pulse" />
              Running
            </span>
          ) : result ? (
            <span className="chip bg-sage-soft text-sage border-[#c8e2d4]">
              {result.toolsUsed.length} tools · {(result.elapsedMs / 1000).toFixed(1)}s
            </span>
          ) : (
            <span className="chip bg-paper text-muted border-line">Idle</span>
          )}
        </div>
      </div>

      {trace.length === 0 && !running && (
        <div className="rounded-xl border border-dashed border-[#cfc8b8] bg-paper/50 p-4">
          <p className="text-xs font-semibold text-ink mb-3">Autonomous loop preview</p>
          <ol className="space-y-2.5">
            {PIPELINE.map((item, i) => (
              <li key={item} className="flex items-start gap-2.5 text-xs text-muted">
                <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full border border-line bg-surface font-mono text-[10px] font-bold text-indigo">
                  {i + 1}
                </span>
                <span className="pt-0.5">{item}</span>
              </li>
            ))}
          </ol>
          <p className="text-[11px] text-muted mt-3 pt-3 border-t border-line">
            Every tool call and its output appear here in real time. No hidden prompts, no invented scheme rules.
          </p>
        </div>
      )}

      <div
        aria-live="polite"
        aria-atomic="false"
        className="space-y-2 max-h-[430px] overflow-y-auto pr-1"
      >
        {trace.map((e) => {
          const style = eventStyle(e.type);
          return (
            <div key={e.step} className="trace-enter rounded-xl border border-line bg-paper/40 px-3 py-2.5">
              <div className="flex items-start gap-2.5">
                <span className={`mt-1.5 h-2 w-2 rounded-full shrink-0 ${style.dot}`} />
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className={`chip border ${style.badge}`}>{style.tag}</span>
                    <span className="text-xs font-bold text-ink truncate">{e.label}</span>
                    <span className="ml-auto font-mono text-[10px] text-muted">{e.elapsedMs}ms</span>
                  </div>
                  <p className="text-[11px] text-muted mt-1 leading-relaxed">{e.detail}</p>
                  {Boolean(e.args || e.result) && (
                    <details className="mt-1.5">
                      <summary className="text-[11px] font-semibold text-indigo cursor-pointer select-none">
                        Inspect tool I/O
                      </summary>
                      <pre className="mt-1.5 max-h-40 overflow-auto rounded-lg bg-ink text-[#e9e6f8] p-2.5 font-mono text-[10px] leading-relaxed whitespace-pre-wrap break-all">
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
        <div role="alert" className="rounded-xl border border-[#f0cdd5] bg-rose-soft px-3 py-2.5 text-xs text-rose">
          <strong>Agent error:</strong> {error}
        </div>
      )}

      {result && (
        <div className="border-t border-line pt-4 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-sm font-bold text-ink">Agent Verdict</h3>
            <span className="chip bg-indigo-soft text-indigo border-[#d2dcf5] font-mono text-[10px]">
              {result.provider}
            </span>
          </div>
          <p className="text-sm leading-relaxed text-ink bg-indigo-soft/45 border border-[#d9e2f6] rounded-xl p-3">
            {result.summary}
          </p>
          <div>
            <p className="text-xs font-bold text-indigo uppercase tracking-wide mb-1.5">Recommended next steps</p>
            <ol className="space-y-1.5">
              {result.nextSteps.map((step, i) => (
                <li key={i} className="flex gap-2 text-xs text-ink leading-relaxed">
                  <span className="font-mono font-bold text-saffron">{i + 1}.</span>
                  <span>{step}</span>
                </li>
              ))}
            </ol>
          </div>
          <div>
            <p className="text-xs font-bold text-indigo uppercase tracking-wide mb-1.5">Official sources cited</p>
            <div className="flex flex-wrap gap-1.5">
              {result.citations.map((c) => (
                <a
                  key={c.url}
                  href={c.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="chip bg-surface text-indigo border-line hover:border-indigo hover:bg-indigo-soft transition-colors"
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
