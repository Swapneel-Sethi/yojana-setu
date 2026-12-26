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
      <header className="bg-[#151C31] text-white grid-paper border-b-4 border-[#E8792B]">
        <div className="mx-auto max-w-[1440px] px-4 sm:px-6 py-4">
          <div className="flex items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#E8792B] text-[#151C31] font-mono font-black text-sm shadow-lg">
                YS
              </div>
              <div>
                <div className="text-lg font-bold tracking-tight leading-none">Yojana Setu</div>
                <div className="text-[11px] text-white/65 mt-1">Autonomous public benefit agent</div>
              </div>
            </div>
            <div className="flex items-center gap-2 sm:gap-3">
              <span className="hidden sm:inline-flex items-center gap-1.5 rounded-full border border-white/20 bg-white/10 px-3 py-1 text-[11px] font-medium text-white/90">
                <span className="h-1.5 w-1.5 rounded-full bg-[#E8792B]" />
                AI Agent Hackathon 2026
              </span>
              <a
                href="https://github.com/Swapneel-Sethi/yojana-setu"
                target="_blank"
                rel="noopener noreferrer"
                className="rounded-lg border border-white/20 px-3 py-1.5 text-xs font-semibold text-white/90 hover:bg-white/10 transition-colors"
              >
                GitHub ↗
              </a>
            </div>
          </div>

          <div className="mt-7 mb-6 max-w-3xl">
            <div className="inline-flex items-center gap-2 rounded-full bg-white/10 border border-white/15 px-3 py-1 text-[11px] font-semibold text-[#ffd2b0] mb-3">
              OPEN INNOVATION · REAL TOOL USE · CITED RULES
            </div>
            <h1 className="text-3xl sm:text-4xl lg:text-[42px] font-bold tracking-tight leading-[1.12]">
              Stop guessing which government schemes you qualify for.
            </h1>
            <p className="text-sm sm:text-base text-white/75 mt-3 leading-relaxed max-w-2xl">
              Yojana Setu is an autonomous AI agent. It reads a citizen profile, discovers welfare schemes,
              checks published eligibility rules, estimates benefits, gathers documents, drafts the official
              application plan, and cites every source.
            </p>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 pb-5">
            {[
              { value: String(SCHEMES.length), label: "Schemes indexed" },
              { value: "6", label: "Agent tools" },
              { value: "100%", label: "Rules cited" },
              { value: "0", label: "Sign-up needed" },
            ].map((stat) => (
              <div key={stat.label} className="rounded-xl border border-white/15 bg-white/[0.07] px-3.5 py-2.5">
                <div className="font-mono text-xl font-bold text-[#ffd2b0]">{stat.value}</div>
                <div className="text-[11px] text-white/65 mt-0.5">{stat.label}</div>
              </div>
            ))}
          </div>
        </div>
      </header>

      <main className="mx-auto w-full max-w-[1440px] flex-1 px-4 sm:px-6 py-6">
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

      <footer className="border-t border-line bg-surface/70">
        <div className="mx-auto max-w-[1440px] px-4 sm:px-6 py-4 flex flex-wrap items-center justify-between gap-2 text-[11px] text-muted">
          <span>Yojana Setu · Built for AI Agent Hackathon 2026 by Cosmicraft Labs</span>
          <span>Reference rules only — always confirm eligibility on official government portals.</span>
        </div>
      </footer>
    </div>
  );
}
