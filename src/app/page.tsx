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

export default function Home() {
  const [profile, setProfile] = useState<Profile>(DEMO_PROFILES[0].profile);
  const [activeDemo, setActiveDemo] = useState<string | null>(DEMO_PROFILES[0].id);
  const [trace, setTrace] = useState<TraceEvent[]>([]);
  const [result, setResult] = useState<AgentResponse | null>(null);
  const [running, setRunning] = useState(false);
  const [error, setError] = useState<string | null>(null);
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

  const selectDemo = (id: string) => {
    const demo = DEMO_PROFILES.find((d) => d.id === id);
    if (!demo) return;
    setActiveDemo(id);
    setProfile(demo.profile);
    void run(demo.profile);
  };

  const changeProfile = (next: Profile) => {
    setProfile(next);
    setActiveDemo(null);
  };

  return (
    <div className="min-h-screen flex flex-col">
      <header className="sticky top-0 z-40 border-b border-hairline bg-canvas/85 backdrop-blur">
        <div className="mx-auto max-w-[1280px] px-6 h-14 flex items-center justify-between gap-4">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="flex h-6 w-6 shrink-0 items-center justify-center rounded-[6px] bg-primary text-white font-mono text-[10px] font-bold">
              YS
            </div>
            <span className="text-[15px] font-semibold track-card truncate">Yojana Setu</span>
          </div>
          <div className="flex items-center gap-2">
            <span className="chip hidden sm:inline-flex">
              <span className="h-1.5 w-1.5 rounded-full bg-success" />
              AI Agent Hackathon 2026
            </span>
            <a
              href="https://github.com/Swapneel-Sethi/yojana-setu"
              target="_blank"
              rel="noopener noreferrer"
              className="btn-secondary !px-3 !py-1.5 text-xs"
            >
              GitHub ↗
            </a>
          </div>
        </div>
      </header>

      <section className="mx-auto w-full max-w-[1280px] px-6 pt-16 pb-12">
        <p className="eyebrow">Open innovation · Real tool use · Cited rules</p>
        <h1 className="mt-4 max-w-3xl text-[36px] sm:text-[48px] lg:text-[56px] font-semibold leading-[1.10] track-display">
          Stop guessing which government schemes you qualify for.
        </h1>
        <p className="mt-4 max-w-2xl text-lg leading-[1.5] text-ink-muted -tracking-[0.1px]">
          Yojana Setu is an autonomous AI agent. It reads a citizen profile, discovers welfare schemes,
          checks published eligibility rules, estimates benefits, gathers documents, drafts the official
          application plan, and cites every source.
        </p>

        <div className="mt-10 grid grid-cols-2 md:grid-cols-4 gap-3">
          {[
            { value: String(SCHEMES.length), label: "Schemes indexed" },
            { value: "6", label: "Agent tools" },
            { value: "100%", label: "Rules cited" },
            { value: "0", label: "Sign-up needed" },
          ].map((stat) => (
            <div key={stat.label} className="card px-4 py-3">
              <div className="text-[22px] font-semibold track-card">{stat.value}</div>
              <div className="text-xs text-ink-subtle mt-0.5">{stat.label}</div>
            </div>
          ))}
        </div>
      </section>

      <main className="mx-auto w-full max-w-[1280px] flex-1 px-6 pb-16">
        <div className="grid grid-cols-1 lg:grid-cols-[320px_minmax(0,1fr)_390px] gap-4 items-start">
          <ProfilePanel
            profile={profile}
            activeDemo={activeDemo}
            running={running}
            onChange={changeProfile}
            onSelectDemo={selectDemo}
            onRun={() => void run(profile)}
          />
          <AgentConsole trace={trace} running={running} result={result} error={error} />
          <ResultsPanel result={result} running={running} />
        </div>
      </main>

      <footer className="border-t border-hairline">
        <div className="mx-auto max-w-[1280px] px-8 py-16 flex flex-wrap items-center justify-between gap-2 text-xs text-ink-subtle">
          <span>Yojana Setu · Built for AI Agent Hackathon 2026 by Cosmicraft Labs</span>
          <span>Reference rules only — always confirm eligibility on official government portals.</span>
        </div>
      </footer>
    </div>
  );
}
