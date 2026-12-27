# Yojana Setu — Autonomous Public Benefit Agent

> Built for **AI Agent Hackathon 2026** by Cosmicraft Labs (Open Innovation track)

**Live demo:** https://yojana-setu-ebon.vercel.app  
**Source:** https://github.com/Swapneel-Sethi/yojana-setu  
**Problem:** Millions of eligible Indian citizens miss government welfare schemes because eligibility rules are scattered, portals are fragmented, and document requirements are unclear. A general chatbot can describe schemes, but its answer is probabilistic, has no rule version, and cannot prove why a decision was made.

**Solution:** Yojana Setu is an autonomous tool-using AI agent wrapped around a **deterministic, versioned rule engine**. Give it a citizen profile. It plans its own steps, calls six tools over an 18-scheme knowledge base (12 central + 6 Bihar state schemes), computes pass / fail / unknown per rule with rule IDs, source URLs and verified dates, lists the exact follow-up questions for unknown facts, builds a document checklist, drafts official application steps, and downloads an application pack with a complete audit record. The LLM never decides eligibility.

![Yojana Setu workspace](docs/ui.png)

## Design system

The UI is rebuilt end to end on the **cohere.com** `DESIGN.md` template from [OpenDesignMD](https://opendesignmd.com/designs/cohere.com/) (MIT licensed; full spec stored at `docs/DESIGN.md`): white editorial canvas, deep green-black (`#003c33`) feature bands, near-black (`#17171c`) agent-console card, soft-stone (`#eeece7`) product surfaces, Space Grotesk display type with Inter UI text and IBM Plex Mono technical labels, pill CTAs, hairline rules, thin-line geometric icons, and rule-separated research tables. The hero headline plays a matrix type-on animation inspired by a reference terminal effect: the Space Grotesk headline is sampled into a cell grid, a glowing scanline cursor sweeps left to right igniting green cells, then holds the completed green matrix briefly before resetting and looping the build continuously, exactly like the reference terminal loop (canvas is `aria-hidden`, the real `<h1>` text is exposed to assistive tech, and `prefers-reduced-motion` renders the completed matrix immediately without animation or looping). The hero also uses an honest two-card product-media composition built from real tool names and rule IDs (no stock photography), and the console shows a hairline coral progress indicator during runs.

---

## Why not just ChatGPT or myScheme?

| Question | ChatGPT + browsing | myScheme | Yojana Setu |
| --- | --- | --- | --- |
| Can explain schemes and fetch sources | Yes | Lists / per-scheme questionnaires | Yes, via grounded tool output |
| Rule-by-rule status | Generates a table on request, but it is LLM judgment | Yes/No per scheme | Computed by deterministic engine: pass / fail / unknown per rule with rule ID |
| Same input + same rule version → same result | No guarantee | Yes for that scheme | Yes — reproducible, with a JSON audit record in every downloaded pack |
| Rule IDs, source URL, verified date per rule | Text can imitate the format | Not exposed | Real fields in `src/lib/schemes.ts`, visible in the UI and audit record |
| Automated regression tests | No | Not user-accessible | `npm run check` asserts exclusions, PM-KISAN land-ceiling removal, Vas Sthal rejection |
| Unknown facts handled explicitly | Asks conversationally | Varies | Rules return UNKNOWN and the agent lists exact follow-up questions |
| Per-scheme checklist + downloadable application pack + audit record | Can draft prose | Documents and procedure per scheme | Generated from structured data in one click |
| Works without the LLM | No | Yes | Yes — deterministic fallback loop |
| Embeddable for CSC / NGO / panchayat help desk | Needs you to build an app around the API | Public portal for citizens | Open `/api/agent` endpoint + product UI |

**Honest positioning:** ChatGPT is better for open-ended exploration and live web freshness. myScheme is the official single-scheme eligibility reference. Yojana Setu is a reproducible multi-scheme eligibility and application-dossier workflow that a frontline help desk can actually run.

## Why this is an AI agent, not a chatbot

| Property | Implementation |
| --- | --- |
| Autonomous planning | xKiro (`cohere/command-a-plus`) chooses which tools to call and in what order, up to 3 model turns |
| Real tool use | 6 typed tools executed server-side against structured scheme rules |
| Multi-step execution | Discover → evaluate → estimate → checklist → draft → verify |
| Context-aware decisions | Every rule check evaluates actual profile fields with pass / fail / unknown states; unknown facts become explicit follow-up questions |
| Grounded output | Final natural-language verdict only uses facts returned by tools; deterministic checks reject any summary that recommends a failed scheme |
| Observable reasoning | NDJSON stream renders every tool call, arguments, and output in the Agent Console |
| Graceful degradation | Model fallback chain + deterministic tool loop if the provider is unavailable |

### Tools

| Tool | What it does |
| --- | --- |
| `search_schemes` | Filters the 18-scheme catalogue by keyword, domain, or level |
| `evaluate_eligibility` | Runs deterministic rule predicates for selected schemes |
| `estimate_benefit` | Returns documented benefits and indicative amounts |
| `build_document_checklist` | Returns required documents plus profile-specific gaps |
| `draft_application` | Returns the official step-by-step application process and portal URL |
| `verify_sources` | Returns official source citations and a verification notice |

### Architecture

- **Frontend:** Next.js 16 App Router, React 19, Tailwind CSS v4, TypeScript (no heavy UI dependencies)
- **Agent API:** `POST /api/agent` streams `application/x-ndjson` events (`status`, `plan`, `tool_start`, `tool_result`, `final`, `error`)
- **Knowledge base:** `src/lib/schemes.ts` — 18 schemes (12 central + 6 Bihar state) with rule IDs, structured rules, documents, application steps, official URLs, and verified dates
- **Deterministic engine:** `src/lib/rules.ts` — profile validation at the API boundary, rule evaluation with unknown semantics, scoring, ranking, needs-info extraction, application pack + JSON audit record generation
- **LLM loop:** `src/lib/llm.ts` + `src/lib/agent.ts` — xKiro OpenAI-compatible function calling over direct REST (no SDK dependency), with model fallback, coverage and citation guards
- **No database, no login, no paid third-party APIs.** Profile data stays in memory for the request.

### Trust and safety

- Rules are **curated reference rules** with official portal links and a verified date (`2026-12-26`), not legal advice. Official portal URLs were re-checked on 2026-12-27 after several 2026 migrations (PMAY-G → `pmayg.dord.gov.in`, PMUY → `pmuy.gov.in`, APY → `pfrda.org.in`, Stand-Up India → `standupmitra.in`, PM-JAY → `beneficiary.nha.gov.in`). `npm run check` guards against obsolete portal domains.
- The UI and generated application packs remind users to verify current criteria and deadlines on official portals.
- Profile input is validated and clamped at the API boundary (`parseProfile`).
- Eligibility checks are deterministic; the LLM cannot invent a scheme rule or benefit amount.
- Missing facts are never guessed: tri-state profile fields (`yes` / `no` / `unknown`) produce `UNKNOWN` rule checks plus the exact question to ask the citizen.
- PM-KISAN rules reflect the post-2019 position: no 2-hectare ceiling, but income-tax, government-employee, pensioner and e-KYC conditions are checked explicitly.
- Each downloaded application pack includes a rule-by-rule audit section and a JSON audit record (inputs, rule IDs, statuses, sources, verified date, decision).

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
npm run check        # asserts 18 schemes, 3 demo profiles, PM-KISAN fixes/exclusions, Vas Sthal rejection, needs-info, rule IDs, citations, trace
```

---

## Demo video

[Watch the narrated step-by-step demo](docs/demo.mp4). It walks through selecting a citizen, watching live tool calls, inspecting rule checks with rule IDs and verified dates, ticking documents, downloading an action pack with audit record, editing a profile, and switching citizens. Voice: British male neural narration with calm JARVIS-inspired cadence and subtle comms EQ.

To regenerate: `pip install edge-tts`, `DEMO_SCENES=<scenes> node scripts/demo-record.cjs`, `python scripts/narration.py` (aligns narration to measured scene timestamps), then mux `docs/recording/narration.wav` with `docs/recording/demo-raw.webm` via ffmpeg.

## Demo script (3 minutes)

1. **0:00–0:25 — Problem.** Millions miss welfare schemes because eligibility, documents, and portals are fragmented. Existing tools list schemes; they do not act.
2. **0:25–1:15 — Live autonomous run.** Page loads; Ramesh (farmer, Bihar, 2 acres, kutcha house) is evaluated automatically. Point to the Agent Console: live tool calls with inspectable I/O across 18 schemes (12 central + 6 Bihar).
3. **1:15–1:50 — Results + audit.** Show eligible / needs-verification counts, expand **Rule checks** to show rule ID, status, reason, verified date and official source. Show the **Needs info** questions, document checklist, and **Download action pack** (includes JSON audit record).
4. **1:50–2:30 — Adaptivity + decisive rejection.** Edit a detail (e.g. confirm PM-KISAN / crop / daughter's class) and re-run to flip UNKNOWN → PASS. Switch to **Sunita** to show a fresh plan. Vas Sthal Kray Sahayata is decisively **not eligible** for a land-owning household (landless condition fails).
5. **2:30–3:00 — Trust + impact.** Same input + same rule version = same result; LLM plans and explains only; deterministic fallback works without the model; embeddable API for CSC / NGO / panchayat help desks.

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

- Covers 18 schemes (12 central + 6 Bihar state) with curated reference rules verified on 2026-12-26; other states, scheme churn, and live portal scraping are out of scope.
- Income thresholds and ration-card checks for SECC-linked schemes are screening proxies; final eligibility is decided by official portals.
- State scheme amounts and class/school conditions follow the cited Bihar notifications; verify before applying.
- No user accounts, persistent storage, or authenticated government submissions by design; application packs are downloaded rather than filed directly.
