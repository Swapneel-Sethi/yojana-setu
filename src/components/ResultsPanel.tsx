"use client";

import { useState } from "react";
import { buildApplicationPack } from "@/lib/rules";
import type { AgentResponse, EligibilityResult } from "@/lib/types";

interface Props {
  result: AgentResponse | null;
  running: boolean;
}

type Filter = "all" | "eligible" | "likely";

const STATUS_META = {
  eligible: { label: "Eligible", color: "#003c33", bg: "#edfce9", border: "#c9e5c4" },
  "likely-eligible": { label: "Needs verification", color: "#8a3b1f", bg: "#fff1ec", border: "#ffad9b" },
  "not-eligible": { label: "Not eligible", color: "#b30000", bg: "#f2f2f2", border: "#d9d9dd" },
};

function downloadPack(profile: AgentResponse["profile"], match: EligibilityResult) {
  const content = buildApplicationPack(profile, match, new Date().toISOString());
  if (!content) return;
  const blob = new Blob([content], { type: "text/markdown;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `yojana-setu-${match.schemeId}.md`;
  a.click();
  URL.revokeObjectURL(url);
}

function SchemeRow({
  match,
  profile,
  checked,
  onToggle,
  featured,
}: {
  match: EligibilityResult;
  profile: AgentResponse["profile"];
  checked: Set<string>;
  onToggle: (key: string) => void;
  featured: boolean;
}) {
  const [saved, setSaved] = useState(false);
  const meta = STATUS_META[match.status];
  const docsDone = match.documents.filter((_, i) => checked.has(`${match.schemeId}:${i}`)).length;

  return (
    <article className={`px-5 py-6 ${featured ? "bg-soft-stone" : "bg-canvas"} border-t border-hairline first:border-t-0`}>
      <div className="flex items-start justify-between gap-4">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2.5">
            <span
              className="mono-label text-[10px] px-2.5 py-1 rounded-full"
              style={{ color: meta.color, background: meta.bg, border: `1px solid ${meta.border}` }}
            >
              {meta.label}
            </span>
            <span className="mono-label text-[11px] text-body-muted">{match.score}% rule match</span>
            <span className="mono-label text-[10px] text-body-muted">{match.level === "State" ? "State · Bihar" : "Central"}</span>
          </div>
          <h4 className="feature-heading mt-3 text-ink">{match.schemeName}</h4>
          <p className="text-sm text-body-muted mt-1">{match.benefit}</p>
        </div>
        <span className="font-mono text-2xl font-normal text-primary shrink-0 tabular-nums">
          {match.score}
        </span>
      </div>

      <details className="mt-4 group">
        <summary className="mono-label text-[11px] text-action-blue cursor-pointer select-none">
          Rule checks · {match.passed} pass / {match.failed} fail / {match.unknown} unknown
        </summary>
        <ul className="mt-3">
          {match.checks.map((c, i) => (
            <li key={i} className="flex items-start gap-3 border-t border-hairline py-2.5 text-[13px] leading-snug">
              <span
                className="font-mono shrink-0 w-3"
                style={{ color: c.status === "pass" ? "#003c33" : c.status === "fail" ? "#b30000" : "#8a3b1f" }}
              >
                {c.status === "pass" ? "✓" : c.status === "fail" ? "✕" : "?"}
              </span>
              <span className="text-ink min-w-0">
                <span className="block">
                  {c.label}
                  <span className="text-body-muted"> — {c.reason}</span>
                </span>
                <span className="block mono-label text-[10px] text-body-muted mt-1 normal-case tracking-normal">
                  Rule {c.ruleId} · verified {c.verifiedOn} ·{" "}
                  <a href={c.sourceUrl} target="_blank" rel="noopener noreferrer" className="underline underline-offset-2 text-action-blue">
                    official source ↗
                  </a>
                </span>
              </span>
            </li>
          ))}
        </ul>
      </details>

      {match.status !== "not-eligible" && match.missingInfo.length > 0 && (
        <div className="mt-4 border border-hairline bg-pale-blue px-4 py-3">
          <p className="mono-label text-[11px] text-primary">Needs info · {match.missingInfo.length} open check{match.missingInfo.length === 1 ? "" : "s"}</p>
          <ul className="mt-2 space-y-1.5">
            {match.missingInfo.map((q, i) => (
              <li key={i} className="flex items-start gap-2 text-[13px] text-ink leading-snug">
                <span className="font-mono text-[#8a3b1f] shrink-0">?</span>
                <span>{q}</span>
              </li>
            ))}
          </ul>
        </div>
      )}

      {match.status !== "not-eligible" && (
        <div className="mt-5 pt-4 border-t border-hairline">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="mono-label text-[11px] text-body-muted">Document checklist · {docsDone}/{match.documents.length}</p>
            {match.missingDocuments.length > 0 && (
              <span className="mono-label text-[10px] text-[#8a3b1f]">{match.missingDocuments.length} to gather</span>
            )}
          </div>
          <ul className="mt-3 grid grid-cols-1 sm:grid-cols-2 gap-x-5 gap-y-1.5">
            {match.documents.map((doc, i) => {
              const key = `${match.schemeId}:${i}`;
              const isChecked = checked.has(key);
              return (
                <li key={key}>
                  <label className="flex items-start gap-2.5 text-[13px] text-ink cursor-pointer py-1">
                    <input
                      type="checkbox"
                      checked={isChecked}
                      onChange={() => onToggle(key)}
                      className="mt-0.5 h-3.5 w-3.5 accent-[#17171c] shrink-0"
                    />
                    <span className={isChecked ? "line-through text-body-muted" : ""}>{doc}</span>
                  </label>
                </li>
              );
            })}
          </ul>
          <div className="flex flex-wrap items-center gap-5 mt-5">
            <button
              type="button"
              onClick={() => {
                downloadPack(profile, match);
                setSaved(true);
                setTimeout(() => setSaved(false), 2200);
              }}
              className="btn-pill-outline"
            >
              {saved ? "Downloaded ✓" : "Download action pack"}
            </button>
            <a href={match.officialUrl} target="_blank" rel="noopener noreferrer" className="text-link">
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
  const [filterState, setFilterState] = useState<{ key: string; value: Filter }>({
    key: "",
    value: "all",
  });
  const filter = filterState.key === runKey ? filterState.value : "all";
  const setFilter = (value: Filter) => setFilterState({ key: runKey, value });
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
  const visible = matches.filter((m) => {
    if (filter === "eligible") return m.status === "eligible";
    if (filter === "likely") return m.status === "likely-eligible";
    return true;
  });

  return (
    <section aria-label="Matched schemes and action plan" className="bg-canvas border border-border-light rounded-lg flex flex-col">
      <div className="p-8 pb-6 border-b border-hairline">
        <p className="mono-label text-slate">03 / Action plan</p>
        <div className="flex flex-wrap items-end justify-between gap-3 mt-2">
          <h2 className="feature-heading">Ranked outcomes.</h2>
          <div>
            {result && <span className="mono-label text-[11px] text-deep-green">{good.length} qualifying schemes</span>}
            {result && <p className="mono-label text-[10px] text-body-muted mt-1">Rule IDs · verified 2026-12-26 · official sources</p>}
          </div>
        </div>
        <div className="flex flex-wrap gap-2 mt-5" role="group" aria-label="Filter results by eligibility">
          {([
            ["all", `All (${matches.length})`],
            ["eligible", `Eligible (${matches.filter((m) => m.status === "eligible").length})`],
            ["likely", `Needs info (${matches.filter((m) => m.status === "likely-eligible").length})`],
          ] as [Filter, string][]).map(([id, label]) => (
            <button key={id} type="button" onClick={() => setFilter(id)} aria-pressed={filter === id} className="btn-pill-outline">
              {label}
            </button>
          ))}
        </div>
      </div>

      {!result && !running && (
        <div className="p-8">
          <p className="mono-label text-[11px] text-slate mb-3">No evaluation yet</p>
          <p className="text-sm text-body-muted leading-relaxed">
            Run the agent to see ranked schemes, exact rule checks, document checklists and downloadable application packs.
          </p>
        </div>
      )}

      {running && !result && (
        <div className="p-8 space-y-4" aria-hidden>
          {[0, 1, 2].map((i) => (
            <div key={i} className="h-24 bg-soft-stone animate-pulse" />
          ))}
        </div>
      )}

      {visible.length > 0 && (
        <div className="xl:max-h-[980px] xl:overflow-y-auto">
          {visible.map((m, i) => (
            <SchemeRow
              key={m.schemeId}
              match={m}
              profile={result!.profile}
              checked={checked}
              onToggle={toggle}
              featured={i === 0 && m.status !== "not-eligible"}
            />
          ))}
        </div>
      )}

      {filter !== "all" && visible.length === 0 && result && (
        <p className="p-8 text-sm text-body-muted">No schemes in this category for the current profile.</p>
      )}

      {result && (
        <p className="micro text-body-muted px-8 py-4 border-t border-hairline leading-relaxed">
          Curated reference rules for demonstration. Government criteria change; verify on the linked official portal before applying.
        </p>
      )}
    </section>
  );
}
