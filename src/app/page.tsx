"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import AgentConsole from "@/components/AgentConsole";
import ProfilePanel from "@/components/ProfilePanel";
import ResultsPanel from "@/components/ResultsPanel";
import { DEMO_PROFILES } from "@/lib/demo";
import { SCHEMES } from "@/lib/schemes";
import type { AgentResponse, Profile, TraceEvent } from "@/lib/types";

interface StreamMessage {
  event?: TraceEvent;
  done?: boolean;
  result?: AgentResponse;
  error?: string;
}

const DOMAINS = ["All", "Farmer", "Health", "Housing", "Education", "Business", "Women"];

function matchesDomain(domain: string, scheme: (typeof SCHEMES)[number]) {
  if (domain === "All") return true;
  const hay = `${scheme.name} ${scheme.domain} ${scheme.description} ${scheme.tags.join(" ")}`.toLowerCase();
  return hay.includes(domain.toLowerCase());
}

function CapabilityIcon({ variant }: { variant: number }) {
  if (variant === 0) {
    return (
      <svg width="40" height="40" viewBox="0 0 40 40" fill="none" stroke="currentColor" strokeWidth="1" aria-hidden>
        <rect x="5" y="5" width="30" height="30" rx="2" />
        <path d="M12 15h16M12 21h10M12 27h13" />
        <circle cx="30" cy="21" r="2" fill="currentColor" stroke="none" />
      </svg>
    );
  }
  if (variant === 1) {
    return (
      <svg width="40" height="40" viewBox="0 0 40 40" fill="none" stroke="currentColor" strokeWidth="1" aria-hidden>
        <circle cx="20" cy="20" r="14" />
        <path d="M20 6v28M6 20h28" />
        <rect x="16" y="16" width="8" height="8" fill="currentColor" stroke="none" />
      </svg>
    );
  }
  return (
    <svg width="40" height="40" viewBox="0 0 40 40" fill="none" stroke="currentColor" strokeWidth="1" aria-hidden>
      <path d="M8 32V8h24v24H8Z" />
      <path d="M14 24l4-5 4 3 5-8" />
      <circle cx="27" cy="14" r="1.5" fill="currentColor" stroke="none" />
    </svg>
  );
}

export default function Home() {
  const [profile, setProfile] = useState<Profile>(DEMO_PROFILES[0].profile);
  const [activeDemo, setActiveDemo] = useState<string | null>(DEMO_PROFILES[0].id);
  const [trace, setTrace] = useState<TraceEvent[]>([]);
  const [result, setResult] = useState<AgentResponse | null>(null);
  const [running, setRunning] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [domain, setDomain] = useState("All");
  const controllerRef = useRef<AbortController | null>(null);
  const ranOnce = useRef(false);

  const run = useCallback(async (target: Profile) => {
    controllerRef.current?.abort();
    const controller = new AbortController();
    controllerRef.current = controller;
    setRunning(true);
    setError(null);
    setTrace([]);
    setResult(null);

    try {
      const res = await fetch("/api/agent", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ profile: target }),
        signal: controller.signal,
      });
      if (!res.ok || !res.body) throw new Error(`Agent request failed (HTTP ${res.status})`);

      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let buffer = "";
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split("\n");
        buffer = lines.pop() ?? "";
        for (const line of lines) {
          if (!line.trim()) continue;
          const msg = JSON.parse(line) as StreamMessage;
          if (msg.event) setTrace((prev) => [...prev, msg.event!]);
          if (msg.done) {
            if (msg.error) setError(msg.error);
            else if (msg.result) setResult(msg.result);
          }
        }
      }
    } catch (err) {
      if (controller.signal.aborted) return;
      setError(err instanceof Error ? err.message : "Agent run failed");
    } finally {
      if (controllerRef.current === controller) setRunning(false);
    }
  }, []);

  useEffect(() => {
    if (ranOnce.current || new URLSearchParams(window.location.search).has("norun")) return;
    ranOnce.current = true;
    void run(DEMO_PROFILES[0].profile);
    return () => controllerRef.current?.abort();
  }, [run]);

  const focusConsoleOnMobile = () => {
    if (!window.matchMedia("(max-width: 1023px)").matches) return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    requestAnimationFrame(() => {
      document
        .getElementById("agent-console")
        ?.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "start" });
    });
  };

  const selectDemo = (id: string) => {
    const demo = DEMO_PROFILES.find((d) => d.id === id);
    if (!demo) return;
    setActiveDemo(id);
    setProfile(demo.profile);
    void run(demo.profile);
    focusConsoleOnMobile();
  };

  const changeProfile = (next: Profile) => {
    setProfile(next);
    setActiveDemo(null);
  };

  const handleRun = () => {
    void run(profile);
    focusConsoleOnMobile();
  };

  const catalogue = SCHEMES.filter((s) => matchesDomain(domain, s));

  return (
    <div className="min-h-screen bg-canvas text-ink">
      <a
        href="#workspace"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:bg-primary focus:text-white focus:px-4 focus:py-2 focus:rounded-full focus:text-sm"
      >
        Skip to workspace
      </a>
      <div className="bg-cohere-black text-white min-h-9 py-2 flex items-center justify-center px-4">
        <p className="micro text-white/75 text-center">
          AI Agent Hackathon 2026 · Cosmicraft Labs — Open Innovation
          <span className="hidden sm:inline">
            {" · "}
            <a href="https://unstop.com/hackathons/ai-agent-hackathon-2026-cosmicraft-labs-1852831" target="_blank" rel="noopener noreferrer" className="underline underline-offset-2 text-white">
              Event details
            </a>
          </span>
        </p>
      </div>

      <header className="border-b border-hairline bg-canvas">
        <div className="mx-auto max-w-[1440px] px-4 sm:px-10 h-16 flex items-center justify-between gap-6">
          <a href="#" className="flex items-center gap-2.5 shrink-0" aria-label="Yojana Setu home">
            <span className="h-7 w-7 border border-primary flex items-center justify-center font-mono text-[11px] text-primary">YS</span>
            <span className="brand-wordmark">Yojana Setu</span>
          </a>
          <nav aria-label="Primary" className="hidden lg:flex items-center gap-8 text-sm text-body-muted">
            <a href="#workspace" className="hover:text-ink">Workspace</a>
            <a href="#method" className="hover:text-ink">How it works</a>
            <a href="#catalogue" className="hover:text-ink">Scheme index</a>
          </nav>
          <div className="flex items-center gap-3 shrink-0">
            <a href="https://github.com/Swapneel-Sethi/yojana-setu" target="_blank" rel="noopener noreferrer" className="btn-pill-outline hide-mobile">
              GitHub ↗
            </a>
            <a href="#workspace" className="btn-primary btn-primary-compact">Launch agent</a>
          </div>
        </div>
      </header>

      <main>
        <section className="mx-auto max-w-[1440px] px-6 sm:px-10 pt-20 pb-16 sm:pt-28 sm:pb-24">
          <div className="max-w-5xl">
            <p className="mono-label text-slate mb-7">Autonomous public benefit agent</p>
            <h1 className="display-hero text-primary">
              Welfare benefits, decoded and acted upon.
            </h1>
            <p className="body-large text-body-muted mt-8 max-w-2xl leading-relaxed">
              Millions qualify for government schemes and never receive them. Yojana Setu reads a citizen profile,
              evaluates published eligibility rules, gathers documents, drafts the application path, and cites every official source.
            </p>
            <div className="flex flex-wrap items-center gap-6 mt-10">
              <a href="#workspace" className="btn-primary">Open the workspace</a>
              <a href="#method" className="text-link">How the agent reasons</a>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1.55fr)_minmax(0,1fr)] gap-4 mt-14">
            <div className="bg-primary text-white rounded-[22px] p-6 sm:p-8 flex flex-col justify-between gap-8">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <p className="mono-label text-[11px] text-white/55">Agent console · sample run</p>
                <span className="chip-dark">Ramesh Kumar · Bihar</span>
              </div>
              <ol className="space-y-0">
                {[
                  { tag: "TOOL", name: "search_schemes", detail: "Query indexed catalogue" },
                  { tag: "TOOL", name: "evaluate_eligibility", detail: "Computed pass / fail / unknown per rule" },
                  { tag: "DONE", name: "Action plan ready", detail: "Document checklist + cited application pack" },
                ].map((row, i) => (
                  <li key={row.name} className="flex items-start gap-4 border-t border-white/15 py-3.5">
                    <span className="mono-label text-[10px] text-coral-soft w-10 shrink-0">{row.tag}</span>
                    <span className="min-w-0 flex-1">
                      <span className="block text-sm font-medium text-white">{row.name}</span>
                      <span className="block text-[13px] text-white/60 mt-0.5">{row.detail}</span>
                    </span>
                    <span className="sr-only">Step {i + 1}</span>
                  </li>
                ))}
              </ol>
              <div className="flex flex-wrap items-center justify-between gap-3 border-t border-white/15 pt-5">
                <p className="text-[13px] text-white/65">Every tool call, input, and output is inspectable.</p>
                <a href="#workspace" className="text-link-light">Open live workspace ↗</a>
              </div>
            </div>

            <div className="bg-soft-stone rounded-[22px] p-6 sm:p-8 flex flex-col justify-between gap-6">
              <div>
                <p className="mono-label text-[11px] text-slate">Decision audit</p>
                <h2 className="feature-heading mt-2">A verdict you can prove.</h2>
                <p className="text-sm text-body-muted mt-2 leading-relaxed">
                  Every criterion carries a rule ID, an official source, and a verified date.
                </p>
              </div>
              <ul className="border-t border-hairline">
                {[
                  { id: "pmkisan-land-ownership", label: "Land recorded in name", status: "PASS", color: "#003c33" },
                  { id: "pmkisan-not-income-tax", label: "Not an income-tax payer", status: "PASS", color: "#003c33" },
                  { id: "pmkisan-ekyc", label: "e-KYC completed", status: "UNKNOWN", color: "#8a3b1f" },
                ].map((r) => (
                  <li key={r.id} className="flex items-start justify-between gap-3 border-b border-hairline py-3">
                    <span className="min-w-0">
                      <span className="block text-[13px] font-medium text-ink">{r.label}</span>
                      <span className="block mono-label text-[10px] text-body-muted mt-0.5 normal-case tracking-normal truncate">
                        {r.id}
                      </span>
                    </span>
                    <span className="mono-label text-[10px] shrink-0" style={{ color: r.color }}>{r.status}</span>
                  </li>
                ))}
              </ul>
              <p className="micro text-body-muted">Rules verified 2026-12-26 · pmkisan.gov.in</p>
            </div>
          </div>

          <div className="grid grid-cols-2 md:grid-cols-4 gap-0 border-t border-hairline mt-14">
            {[
              { value: String(SCHEMES.length), label: "Schemes indexed" },
              { value: "6", label: "Agent tools" },
              { value: "100%", label: "Rules cited" },
              { value: "0", label: "Sign-up required" },
            ].map((stat, i) => (
              <div
                key={stat.label}
                className={[
                  "py-7",
                  i % 2 === 1 ? "border-l border-hairline pl-5 sm:pl-8" : "",
                  i >= 2 ? "border-t border-hairline md:border-t-0" : "",
                  i > 0 ? "md:border-l md:border-hairline md:pl-10" : "",
                ].join(" ")}
              >
                <div className="stat-value">{stat.value}</div>
                <div className="mono-label text-[11px] text-slate mt-2">{stat.label}</div>
              </div>
            ))}
          </div>
        </section>

        <section id="workspace" className="mx-auto max-w-[1440px] px-6 sm:px-10 pb-24 scroll-mt-20">
          <div className="flex flex-wrap items-end justify-between gap-4 mb-8">
            <div>
              <p className="mono-label text-slate">Live product surface</p>
              <h2 className="section-heading mt-2">From profile to application pack.</h2>
            </div>
            <p className="text-sm text-body-muted max-w-md">
              Select a reference citizen, inspect every tool call, then edit the profile and re-run.
            </p>
          </div>
          <div className="grid grid-cols-1 lg:grid-cols-[340px_minmax(0,1fr)] xl:grid-cols-[340px_minmax(0,1fr)_420px] gap-6 items-start">
            <ProfilePanel
              profile={profile}
              activeDemo={activeDemo}
              running={running}
              onChange={changeProfile}
              onSelectDemo={selectDemo}
              onRun={handleRun}
            />
            <div id="agent-console" className="min-w-0 scroll-mt-24">
              <AgentConsole trace={trace} running={running} result={result} error={error} />
            </div>
            <div className="min-w-0 lg:col-span-2 xl:col-span-1">
              <ResultsPanel result={result} running={running} />
            </div>
          </div>
        </section>

        <section id="method" className="mx-auto max-w-[1440px] px-6 sm:px-10 pb-24 scroll-mt-20">
          <div className="dark-feature-band">
            <div className="flex flex-wrap items-end justify-between gap-6">
              <div className="max-w-2xl">
                <p className="mono-label text-coral-soft mb-5">Method / 06 tools</p>
                <h2 className="section-heading text-white">An agent, not another chat box.</h2>
                <p className="body-large text-white/75 mt-5 leading-relaxed">
                  Every recommendation is produced by a tool call against versioned scheme rules. The model plans the sequence;
                  deterministic code performs the eligibility decision.
                </p>
              </div>
              <a href="#catalogue" className="text-link-light">Inspect the scheme index ↗</a>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-10 mt-14">
              {[
                {
                  label: "01 / Discovery",
                  title: "Searches before it speaks.",
                  body: "Plans its own tool sequence: discovers relevant central schemes, evaluates rule predicates, estimates documented benefits, and checks for missing documents.",
                },
                {
                  label: "02 / Determinism",
                  title: "Rules are computed, not guessed.",
                  body: "Each criterion returns pass, fail, or unknown with a reason. The language model cannot invent an income cap, benefit amount, or portal URL.",
                },
                {
                  label: "03 / Evidence",
                  title: "Cited and verifiable.",
                  body: "Verifies official sources before answering, streams every tool input and output, and generates a downloadable application pack for each match.",
                },
              ].map((item, i) => (
                <div key={item.label} className="capability-card capability-card-dark">
                  <div className="text-coral-soft mb-5"><CapabilityIcon variant={i} /></div>
                  <p className="mono-label text-[11px] text-coral-soft">{item.label}</p>
                  <h3 className="feature-heading mt-3">{item.title}</h3>
                  <p className="text-sm text-white/70 mt-3 leading-relaxed">{item.body}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        <section id="catalogue" className="mx-auto max-w-[1440px] px-6 sm:px-10 pb-24 scroll-mt-20">
          <div className="flex flex-wrap items-end justify-between gap-6 mb-8">
            <div>
              <p className="mono-label text-slate">Scheme index / {SCHEMES.length} entries</p>
              <h2 className="section-heading mt-2">The catalogue behind the agent.</h2>
            </div>
            <div className="flex flex-wrap gap-2" role="group" aria-label="Filter schemes by domain">
              {DOMAINS.map((d) => (
                <button key={d} type="button" onClick={() => setDomain(d)} aria-pressed={domain === d} className="btn-pill-outline">
                  {d}
                </button>
              ))}
            </div>
          </div>
          <div className="border-b border-hairline">
            <div className="hidden md:grid grid-cols-[minmax(0,2fr)_minmax(0,1.2fr)_minmax(0,1.6fr)_auto] gap-6 py-3 text-slate">
              <span className="mono-label text-[11px]">Scheme</span>
              <span className="mono-label text-[11px]">Domain</span>
              <span className="mono-label text-[11px]">Documented benefit</span>
              <span className="mono-label text-[11px]">Source</span>
            </div>
            {catalogue.map((s) => (
              <div key={s.id} className="research-row grid grid-cols-1 md:grid-cols-[minmax(0,2fr)_minmax(0,1.2fr)_minmax(0,1.6fr)_auto] gap-2 md:gap-6 items-start md:items-center py-5 px-2 md:px-0">
                <div>
                  <p className="text-[15px] font-medium text-ink">{s.name}</p>
                  <p className="micro text-body-muted mt-0.5">{s.ministry}</p>
                </div>
                <p className="text-sm text-body-muted">{s.domain}</p>
                <p className="text-sm text-ink">{s.benefit}</p>
                <a href={s.officialUrl} target="_blank" rel="noopener noreferrer" className="text-link whitespace-nowrap">
                  Official portal ↗
                </a>
              </div>
            ))}
          </div>
        </section>
      </main>

      <footer className="bg-primary text-white">
        <div className="mx-auto max-w-[1440px] px-6 sm:px-10 py-16">
          <p className="mono-label text-coral mb-5">AI Agent Hackathon 2026</p>
          <div className="flex flex-wrap items-end justify-between gap-8 border-b border-white/20 pb-12">
            <h2 className="display-product text-white max-w-4xl">Built for the people systems leave behind.</h2>
            <div className="flex flex-wrap gap-6">
              <a href="https://github.com/Swapneel-Sethi/yojana-setu" target="_blank" rel="noopener noreferrer" className="text-link-light">Source repository ↗</a>
              <a href="https://discord.gg/dnpPP2x2Fn" target="_blank" rel="noopener noreferrer" className="text-link-light">Community ↗</a>
            </div>
          </div>
          <div className="flex flex-wrap items-center justify-between gap-4 pt-6">
            <p className="micro text-white/55">Yojana Setu · Reference rules, not legal advice. Always confirm current criteria on official portals.</p>
            <p className="micro text-white/55">Design system: cohere.com · OpenDesignMD (MIT)</p>
          </div>
        </div>
      </footer>
    </div>
  );
}
