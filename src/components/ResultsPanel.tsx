"use client";

import { useState } from "react";
import { buildApplicationPack } from "@/lib/rules";
import type { AgentResponse, EligibilityResult } from "@/lib/types";

interface Props {
  result: AgentResponse | null;
  running: boolean;
}

const STATUS_META = {
  eligible: { label: "Eligible", cls: "bg-sage-soft text-sage border-[#c8e2d4]" },
  "likely-eligible": { label: "Likely eligible", cls: "bg-[#fcf0e6] text-saffron border-[#f2d6c0]" },
  "not-eligible": { label: "Not eligible", cls: "bg-rose-soft text-rose border-[#f0cdd5]" },
};

function downloadPack(profile: AgentResponse["profile"], match: EligibilityResult) {
  const content = buildApplicationPack(profile, match);
  if (!content) return;
  const blob = new Blob([content], { type: "text/markdown;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `yojana-setu-${match.schemeId}.md`;
  a.click();
  URL.revokeObjectURL(url);
}

function SchemeCard({
  match,
  profile,
  checked,
  onToggle,
}: {
  match: EligibilityResult;
  profile: AgentResponse["profile"];
  checked: Set<string>;
  onToggle: (key: string) => void;
}) {
  const meta = STATUS_META[match.status];
  const docsDone = match.documents.filter((_, i) => checked.has(`${match.schemeId}:${i}`)).length;

  return (
    <article className="rounded-xl border border-line bg-surface p-3.5 transition-shadow hover:shadow-md">
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className={`chip border ${meta.cls}`}>{meta.label}</span>
            <span className="font-mono text-[11px] font-bold text-indigo">{match.score}% match</span>
          </div>
          <h4 className="text-sm font-bold text-ink mt-1.5 leading-snug">{match.schemeName}</h4>
          <p className="text-[11px] text-saffron font-semibold mt-0.5">{match.benefit}</p>
        </div>
        <div
          className="shrink-0 h-10 w-10 rounded-full flex items-center justify-center font-mono text-xs font-bold border-2"
          style={{
            borderColor: match.status === "eligible" ? "#256B4D" : match.status === "likely-eligible" ? "#C2570E" : "#A8324A",
            color: match.status === "eligible" ? "#256B4D" : match.status === "likely-eligible" ? "#C2570E" : "#A8324A",
          }}
          aria-label={`${match.score} percent rule match`}
        >
          {match.score}
        </div>
      </div>

      <div className="h-1.5 w-full rounded-full bg-paper overflow-hidden mt-3" aria-hidden>
        <div
          className="h-full rounded-full"
          style={{
            width: `${match.score}%`,
            background: match.status === "eligible" ? "#256B4D" : match.status === "likely-eligible" ? "#E8792B" : "#A8324A",
          }}
        />
      </div>

      <details className="mt-2.5 group">
        <summary className="text-[11px] font-semibold text-indigo cursor-pointer select-none">
          Rule checks ({match.passed} pass · {match.failed} fail · {match.unknown} unknown)
        </summary>
        <ul className="mt-2 space-y-1.5">
          {match.checks.map((c, i) => (
            <li key={i} className="flex items-start gap-2 text-[11px] leading-snug">
              <span
                className={`font-mono font-bold shrink-0 ${
                  c.status === "pass" ? "text-sage" : c.status === "fail" ? "text-rose" : "text-saffron"
                }`}
              >
                {c.status === "pass" ? "✓" : c.status === "fail" ? "✕" : "?"}
              </span>
              <span className="text-ink">
                {c.label}
                <span className="text-muted"> — {c.reason}</span>
              </span>
            </li>
          ))}
        </ul>
      </details>

      {match.status !== "not-eligible" && (
        <div className="mt-3 pt-2.5 border-t border-line">
          <div className="flex items-center justify-between gap-2">
            <p className="text-[11px] font-bold text-indigo uppercase tracking-wide">
              Document checklist ({docsDone}/{match.documents.length})
            </p>
            {match.missingDocuments.length > 0 && (
              <span className="chip bg-rose-soft text-rose border-[#f0cdd5] text-[10px]">
                {match.missingDocuments.length} to gather
              </span>
            )}
          </div>
          <ul className="mt-2 space-y-1">
            {match.documents.map((doc, i) => {
              const key = `${match.schemeId}:${i}`;
              const isChecked = checked.has(key);
              return (
                <li key={key}>
                  <label className="flex items-start gap-2 text-[11px] text-ink cursor-pointer py-0.5">
                    <input
                      type="checkbox"
                      checked={isChecked}
                      onChange={() => onToggle(key)}
                      className="mt-0.5 h-3.5 w-3.5 accent-[#233A7E] shrink-0"
                    />
                    <span className={isChecked ? "line-through text-muted" : ""}>{doc}</span>
                  </label>
                </li>
              );
            })}
          </ul>
          <div className="flex flex-wrap gap-2 mt-3">
            <button
              type="button"
              onClick={() => downloadPack(profile, match)}
              className="btn-secondary text-[11px] px-2.5 py-1.5"
            >
              Download action pack
            </button>
            <a
              href={match.officialUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="btn-secondary text-[11px] px-2.5 py-1.5"
            >
              Official portal ↗
            </a>
          </div>
        </div>
      )}
    </article>
  );
}

export default function ResultsPanel({ result, running }: Props) {
  const runKey = result ? `${result.profile.name}:${result.elapsedMs}` : "";
  const [docState, setDocState] = useState<{ key: string; items: Set<string> }>({
    key: "",
    items: new Set(),
  });
  const checked = docState.key === runKey ? docState.items : new Set<string>();
  const toggle = (key: string) => {
    const next = new Set(checked);
    if (next.has(key)) next.delete(key);
    else next.add(key);
    setDocState({ key: runKey, items: next });
  };

  const matches = result?.matches ?? [];
  const good = matches.filter((m) => m.status !== "not-eligible");

  return (
    <section aria-label="Matched schemes and action plan" className="card p-4 sm:p-5 flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="text-sm font-bold tracking-wide uppercase text-indigo">3 · Action Plan</h2>
          <p className="text-xs text-muted mt-0.5">Ranked by rule fit and documented benefit</p>
        </div>
        {result && (
          <span className="chip bg-sage-soft text-sage border-[#c8e2d4]">
            {good.length} match{good.length === 1 ? "" : "es"}
          </span>
        )}
      </div>

      {!result && !running && (
        <div className="rounded-xl border border-dashed border-[#cfc8b8] bg-paper/50 p-5 text-center">
          <div className="mx-auto mb-3 flex h-11 w-11 items-center justify-center rounded-full bg-indigo-soft text-indigo font-mono text-lg font-bold">
            03
          </div>
          <p className="text-sm font-semibold text-ink">No action plan yet</p>
          <p className="text-xs text-muted mt-1 leading-relaxed">
            Run the agent to see ranked schemes, exact rule checks, document checklists and ready-to-download application packs.
          </p>
        </div>
      )}

      {running && !result && (
        <div className="space-y-2" aria-hidden>
          {[0, 1, 2].map((i) => (
            <div key={i} className="h-28 rounded-xl bg-paper/70 border border-line animate-pulse" />
          ))}
        </div>
      )}

      {matches.length > 0 && (
        <div className="space-y-2.5 max-h-[820px] overflow-y-auto pr-1">
          {matches.map((m) => (
            <SchemeCard key={m.schemeId} match={m} profile={result!.profile} checked={checked} onToggle={toggle} />
          ))}
        </div>
      )}

      {result && (
        <p className="text-[10px] text-muted leading-relaxed border-t border-line pt-2.5">
          Curated reference rules for demonstration. Government criteria and income caps change; always verify on the linked official portal before applying.
        </p>
      )}
    </section>
  );
}
