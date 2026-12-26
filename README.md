# Yojana Setu — Autonomous Public Benefit Agent

> Built for **AI Agent Hackathon 2026** by Cosmicraft Labs (Open Innovation track)

**Live demo:** https://yojana-setu-ebon.vercel.app  
**Source:** https://github.com/Swapneel-Sethi/yojana-setu  
**Problem:** Millions of eligible Indian citizens miss government welfare schemes because eligibility rules are scattered, portals are fragmented, and document requirements are unclear. Static lists and chatbots can describe schemes, but they do not reason over a citizen's profile, verify rules, and prepare an application plan.

**Solution:** Yojana Setu is an autonomous tool-using AI agent. Give it a citizen profile. It plans its own steps, calls six tools over a curated scheme knowledge base, checks published eligibility rules deterministically, estimates documented benefits, builds a missing-document checklist, drafts official application steps, verifies sources, and streams the entire trajectory live in the UI.

![Yojana Setu workspace](docs/ui.png)

## Design system

The UI is rebuilt end to end on the **cohere.com** `DESIGN.md` template from [OpenDesignMD](https://opendesignmd.com/designs/cohere.com/) (MIT licensed; full spec stored at `docs/DESIGN.md`): white editorial canvas, deep green-black (`#003c33`) feature bands, near-black (`#17171c`) agent-console card, soft-stone (`#eeece7`) product surfaces, Space Grotesk display type with Inter UI text and IBM Plex Mono technical labels, pill CTAs, hairline rules, thin-line geometric icons, and rule-separated research tables.

---

## Why this is an AI agent, not a chatbot

| Property | Implementation |
| --- | --- |
| Autonomous planning | xKiro (`cohere/command-a-plus`) chooses which tools to call and in what order, up to 4 model turns |
| Real tool use | 6 typed tools executed server-side against structured scheme rules |
| Multi-step execution | Discover → evaluate → estimate → checklist → draft → verify |
| Context-aware decisions | Every rule check evaluates actual profile fields with pass / fail / unknown states |
| Grounded output | Final natural-language verdict only uses facts returned by tools; no invented scheme rules |
| Observable reasoning | NDJSON stream renders every tool call, arguments, and output in the Agent Console |
| Graceful degradation | Model fallback chain + deterministic tool loop if the provider is unavailable |

### Tools

| Tool | What it does |
| --- | --- |
| `search_schemes` | Filters the 12-scheme catalogue by keyword, domain, or level |
| `evaluate_eligibility` | Runs deterministic rule predicates for selected schemes |
| `estimate_benefit` | Returns documented benefits and indicative amounts |
| `build_document_checklist` | Returns required documents plus profile-specific gaps |
| `draft_application` | Returns the official step-by-step application process and portal URL |
| `verify_sources` | Returns official source citations and a verification notice |

### Architecture

- **Frontend:** Next.js 16 App Router, React 19, Tailwind CSS v4, TypeScript (no heavy UI dependencies)
- **Agent API:** `POST /api/agent` streams `application/x-ndjson` events (`status`, `plan`, `tool_start`, `tool_result`, `final`, `error`)
- **Knowledge base:** `src/lib/schemes.ts` — 12 central schemes with structured rules, documents, application steps, and official URLs
- **Deterministic engine:** `src/lib/rules.ts` — profile validation at the API boundary, rule evaluation, scoring, ranking, application-pack generation
- **LLM loop:** `src/lib/llm.ts` + `src/lib/agent.ts` — xKiro OpenAI-compatible function calling over direct REST (no SDK dependency), with model fallback, coverage and citation guards
- **No database, no login, no paid third-party APIs.** Profile data stays in memory for the request.

### Trust and safety

- Rules are **curated reference rules** with official portal links, not legal advice.
- The UI and generated application packs remind users to verify current criteria and deadlines on official portals.
- Profile input is validated and clamped at the API boundary (`parseProfile`).
- Eligibility checks are deterministic; the LLM cannot invent a scheme rule or benefit amount.

---

## Run locally

```bash
npm install
cp .env.example .env.local   # set XKIRO_API_KEY
npm run dev
```

Open http://localhost:3000. The default demo profile (**Ramesh, farmer in Bihar**) runs automatically on page load.

Environment variables:

| Variable | Required | Description |
| --- | --- | --- |
| `XKIRO_API_KEY` | No* | Enables xKiro LLM tool calling. Without it, the deterministic tool loop still runs. |
| `XKIRO_BASE_URL` | No | Defaults to `https://xkiro.com/v1` |
| `XKIRO_MODEL` | No | Defaults to `cohere/command-a-plus` |

Verify build and end-to-end behaviour:

```bash
npm run build
npm run start
npm run check        # asserts health, 3 demo profiles, tools, citations, streamed trace
```

---

## Demo video

[Watch the 2:11 narrated step-by-step demo](docs/demo.mp4). It walks through selecting a citizen, watching live tool calls, inspecting rule checks, ticking documents, downloading an action pack, editing a profile, and switching citizens. Voice: British male neural narration with calm JARVIS-inspired cadence and subtle comms EQ.

To regenerate: `pip install edge-tts`, `DEMO_SCENES=<scenes> node scripts/demo-record.cjs`, `python scripts/narration.py` (aligns narration to measured scene timestamps), then mux `docs/recording/narration.wav` with `docs/recording/demo-raw.webm` via ffmpeg.

## Demo script (3 minutes)

1. **0:00–0:25 — Problem.** Millions miss welfare schemes because eligibility, documents, and portals are fragmented. Existing tools list schemes; they do not act.
2. **0:25–1:15 — Live autonomous run.** Page loads; Ramesh (farmer, Bihar, 2 acres, kutcha house) is evaluated automatically. Point to the Agent Console: live `search_schemes`, `evaluate_eligibility`, `build_document_checklist`, `verify_sources` calls with inspectable I/O.
3. **1:15–1:50 — Results.** Show ranked matches (PM-KISAN, PMAY-G, Kisan Credit Card), 100% rule check breakdown, document checklist, and one-click **Download action pack**.
4. **1:50–2:30 — Adaptivity.** Click **Sunita** (street vendor, UP, SC, girl child aged 7). Agent re-plans and surfaces PM SVANidhi, PM Ujjwala 2.0, Sukanya Samriddhi, Stand-Up India. Edit a field to show real-time rule recomputation.
5. **2:30–3:00 — Trust + impact.** Show official portal citations, deterministic rule checks, cited-source guarantee, responsive civic-tech UI, and the honest verification disclaimer.

---

## Hackathon rubric coverage

| Criterion | Weight | How addressed |
| --- | --- | --- |
| Quiz | 10% | Separate opening round |
| Idea, Development & Feasibility | 40% | Overlooked real-world problem; genuine autonomous tool loop; deterministic rules prevent hallucination; no paid infra |
| UI/UX Design | 25% | Cohere enterprise design system, monumental editorial hero, dark agent-console card, soft-stone product surfaces, live streaming trace, taxonomy filters, rule-separated scheme index, keyboard/ARIA support, responsive layout, reduced-motion support |
| Deployment & Implementation | 15% | Public Next.js deployment, `/api/health`, `/api/schemes`, `/api/agent`, automated self-check |
| Explanation & Presentation | 10% | Clear README, 3-minute script, transparent tool I/O, source citations |

---

## Limitations

- Covers 12 central schemes with curated 2025–26 reference rules; state-specific schemes and live portal scraping are out of scope.
- Income thresholds for SECC-linked schemes are screening proxies; final eligibility is decided by official portals.
- No user accounts or persistent storage by design, so application packs are downloaded rather than submitted to government portals.
