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
      return { dot: "bg-success", badge: "text-ink-muted", tag: "RESULT" };
    case "tool_start":
      return { dot: "bg-primary live-dot", badge: "text-primary-hover", tag: "TOOL" };
    case "plan":
      return { dot: "bg-primary", badge: "text-primary-hover", tag: "PLAN" };
    case "final":
      return { dot: "bg-success", badge: "text-ink-muted", tag: "DONE" };
    case "error":
      return { dot: "bg-danger", badge: "text-danger", tag: "ERROR" };
    default:
      return { dot: "bg-ink-tertiary", badge: "text-ink-subtle", tag: "STEP" };
  }
}

export default function AgentConsole({ trace, running, result, error }: Props) {
  return (
    <section aria-label="Agent execution console" className="card p-4 sm:p-5 flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="eyebrow">2 · Agent Console</h2>
          <p className="text-xs text-ink-subtle mt-1">Live multi-step tool trajectory</p>
        </div>
        <div className="flex items-center gap-2">
          {running ? (
            <span className="chip">
              <span className="h-1.5 w-1.5 rounded-full bg-primary animate-pulse" />
              Running
            </span>
          ) : result ? (
            <span className="chip font-mono !text-[11px]">
              {result.toolsUsed.length} tools · {(result.elapsedMs / 1000).toFixed(1)}s
            </span>
          ) : (
            <span className="chip">Idle</span>
          )}
        </div>
      </div>

      {trace.length === 0 && !running && (
        <div className="rounded-lg border border-hairline bg-surface-2 p-4">
          <p className="text-xs font-medium text-ink mb-3">Autonomous loop preview</p>
          <ol className="space-y-2.5">
            {PIPELINE.map((item, i) => (
              <li key={item} className="flex items-start gap-2.5 text-xs text-ink-subtle">
                <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-[4px] border border-hairline bg-surface-1 font-mono text-[10px] font-bold text-primary-hover">
                  {i + 1}
                </span>
                <span className="pt-0.5">{item}</span>
              </li>
            ))}
          </ol>
          <p className="text-[11px] text-ink-tertiary mt-3 pt-3 border-t border-hairline leading-relaxed">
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
            <div key={e.step} className="trace-enter rounded-lg border border-hairline bg-surface-2 px-3 py-2.5">
              <div className="flex items-start gap-2.5">
                <span className={`mt-1.5 h-1.5 w-1.5 rounded-full shrink-0 ${style.dot}`} />
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className={`font-mono text-[10px] font-bold tracking-wide ${style.badge}`}>{style.tag}</span>
                    <span className="text-xs font-medium text-ink truncate">{e.label}</span>
                    <span className="ml-auto font-mono text-[10px] text-ink-tertiary">{e.elapsedMs}ms</span>
                  </div>
                  <p className="text-[11px] text-ink-subtle mt-1 leading-relaxed">{e.detail}</p>
                  {Boolean(e.args || e.result) && (
                    <details className="mt-1.5">
                      <summary className="text-[11px] font-medium text-primary-hover cursor-pointer select-none">
                        Inspect tool I/O
                      </summary>
                      <pre className="mt-1.5 max-h-40 overflow-auto rounded-md border border-hairline bg-canvas p-2.5 font-mono text-[10px] leading-relaxed text-ink-muted whitespace-pre-wrap break-all">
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
        <div role="alert" className="rounded-lg border border-hairline bg-surface-2 px-3 py-2.5 text-xs text-danger">
          <strong>Agent error:</strong> {error}
        </div>
      )}

      {result && (
        <div className="border-t border-hairline pt-4 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-sm font-semibold text-ink track-card">Agent Verdict</h3>
            <span className="chip font-mono !text-[10px]">{result.provider}</span>
          </div>
          <p className="text-sm leading-relaxed text-ink-muted bg-surface-2 border border-hairline rounded-lg p-3">
            {result.summary}
          </p>
          <div>
            <p className="eyebrow !text-[11px] mb-1.5">Recommended next steps</p>
            <ol className="space-y-1.5">
              {result.nextSteps.map((step, i) => (
                <li key={i} className="flex gap-2 text-xs text-ink-muted leading-relaxed">
                  <span className="font-mono font-bold text-primary-hover">{i + 1}.</span>
                  <span>{step}</span>
                </li>
              ))}
            </ol>
          </div>
          <div>
            <p className="eyebrow !text-[11px] mb-1.5">Official sources cited</p>
            <div className="flex flex-wrap gap-1.5">
              {result.citations.map((c) => (
                <a
                  key={c.url}
                  href={c.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="chip hover:border-hairline-strong hover:text-ink transition-colors"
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
