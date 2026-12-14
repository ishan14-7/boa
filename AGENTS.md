# boa — guide for people and coding agents

boa ("a board of agents") is an autonomous finance team for any company. A company connects its books, answers a short multiple-choice interview and picks teammates. The agents then reconcile records, catch billing errors, draft disputes and book entries. Each decision comes with its evidence, and anything above your limits waits for a person.

This file explains the whole project from scratch: what it does, how it is built, where each thing lives, and the rules to keep when you change it. Read it before you touch the code.

- Live: https://boa-lake.vercel.app (Vercel project `boa`, team `ishan14-7s-projects`)
- Repo: https://github.com/ishan14-7/boa (private, branch `main`)
- Built for a fintech hackathon. MOA (trymoa.work) was the reference for product ideas. No MOA code or art is used.

---

## 1. The product in one page

| Surface | Route | What it is |
|---|---|---|
| Landing | `/` | Marketing page: hero, the "Bo and the mice" story, connectors, workflows, how it works, evidence trail, approve / yes-but / reject demo, the role roster, demos, FAQ. |
| Onboarding | `/onboard` | Four steps: **Company** (name + category) → **Connect data** → **Questions** (11 fixed multiple-choice) → **Your team**. A live knowledge graph grows on the right. |
| Workspace | `/c/[id]` | One company. Tabs: **Agents** (live office + command pane), **Knowledge graph**, **Board**, **Rulebook**, **Audit trail**. A toggle in the header switches the whole app between the **pixel** and **ASCII** themes. |
| Office | `/office` | "A day at the office": a scripted pixel office from 09:00 to 18:00. A showcase, not wired to live data (the live version is the Agents tab). |

Two **demo companies** ship with the app and are shared by every visitor: **Sarvam AI** (`/c/sarvam`, AI lab: GPU bills, API billing, GST) and **Amul** (`/c/amul`, dairy: milk bills, scheme claims, freight). Every record in them is made up, and the UI says so ("Simulated · not affiliated").

Any company you onboard is **private to the browser that created it** (see §6).

### The life of a case
1. Records arrive (a file, a connector, the demo's live feed, or **Run a scenario**).
2. `detect()` finds records that should start a case (a GPU invoice line, a purchase bill, a scheme claim…) and opens a **work item**.
3. The case moves through a **pipeline** of roles, e.g. `steward → compute_auditor → contract_analyst → controls_lead → liaison`. Each stage writes a **step**. Moving between agents is a **handoff**, which you see as a pixel employee walking a note between desks.
4. The core role runs a deterministic **check** that returns a **finding**: which sources disagree, which source wins and why, the clauses cited, the rupee impact and a proposed action.
5. The **Controls Lead** applies the **rulebook**:
   - **clean** (everything matches): close it.
   - **accept** (a small difference under a tolerance rule): close it.
   - **auto** (under an act-alone limit): act and log it.
   - **ask**: open an approval and wait for you.
6. You **Approve**, **Reject** or say **"Yes, but…"**. Your note becomes a **correction** (a precedent). Two corrections of the same shape make the Controls Lead **propose a rule**, and it applies only once you approve it.
7. On execution the liaison drafts the letter (LLM, with a template fallback) and an entry is booked. Every write goes through the **gateway** and lands in the hash-chained **audit log**.

---

## 2. Stack

- **Next.js 16.4.6** (App Router, Turbopack), **React 19**, **TypeScript**, **Tailwind CSS 4**. Next 16 differs from older versions: `middleware.ts` is now `src/proxy.ts`, and `PageProps` / `LayoutProps` are generated types. Check `node_modules/next/dist/docs/` before using any Next API (see the block at the end of this file).
- **Database:** `@libsql/client`. It uses **Turso** in production (`TURSO_DATABASE_URL` + `TURSO_AUTH_TOKEN`). Locally it falls back to a SQLite file at `data/boa.db` (on Vercel without Turso: `/tmp/boa.db`, which resets on cold start).
- **LLM:** NVIDIA NIM through the `openai` SDK (OpenAI-compatible). The default model is `nvidia/nemotron-3.5-super-vl-120b-a12b`, with thinking off. It is **optional**: every LLM call has a deterministic fallback.
- **Graphs:** `react-force-graph-2d` for the knowledge graph. `@xyflow/react` is still a dependency (its CSS is imported in the root layout), but no current screen uses it.
- **Parsing:** `papaparse` (CSV), `xlsx` (Excel), `fast-xml-parser` (Tally XML), `unpdf` (PDF text), `pg` / `mysql2` (read-only DB connectors), `zod` (validating LLM JSON).
- **Icons:** `lucide-react`. Connector brand marks come from Simple Icons (CC0), copied into `src/lib/logos.ts`.

---

## 3. Run it

```bash
npm install
cp .env.example .env.local      # optional: add NVIDIA_API_KEY from build.nvidia.com
npm run dev                     # http://localhost:3000
```

| Script | What it does |
|---|---|
| `npm run dev` | Dev server. The first request seeds Sarvam and Amul. |
| `npm run build` | Production build. Must pass before any deploy. |
| `npm run demo` | Production build served on :3000: the safest way to run a live demo locally. |
| `npm run lint` | ESLint (`site/` is ignored). |
| `npm run typecheck` | `tsc --noEmit`. |
| `npm run eval` | Runs both demo companies end to end on a scratch database and scores every planted case against its answer key, plus guardrail, learning-loop and audit-chain checks. **Must stay 24/24.** |
| `npm run samples` | Regenerates the sample files in `public/samples/` from the seeds. |
| `node scripts/logos.mjs` | Regenerates `src/lib/logos.ts` from the `simple-icons` dev dependency. |

### Environment variables

| Variable | Needed? | Effect |
|---|---|---|
| `NVIDIA_API_KEY` | optional | Turns on NIM for explanations, letters, the Ask box, free-text scenarios, research and column mapping. |
| `NIM_MODEL`, `NIM_BASE_URL` | optional | Override the model or endpoint. |
| `TURSO_DATABASE_URL`, `TURSO_AUTH_TOKEN` | production | Shared, durable database. Without them each serverless instance has its own throwaway SQLite. |
| `BOA_SPEED` | optional | A value above 1 makes agents move faster (demo pacing). |

**Never commit secrets.** `.env.local`, `data/` and `.vercel/` are gitignored. Keep it that way.

### Deploy

```bash
npm run build && npx vercel@latest deploy --prod --yes
```

The Vercel project is linked from the CLI, not from GitHub, so a push does **not** deploy. Production env vars (NVIDIA key, NIM model, Turso) are set in the Vercel project.

---

## 4. Repository map

```
boa/
├─ AGENTS.md                 this file
├─ README.md                 public overview + hackathon submission links (deck, video, presenter guide)
├─ deck/                     12-slide story deck (HTML slides → boa-deck.pdf via build-pdf.mjs, needs Chrome),
│                            demo videos, PRESENTING.md (timed script + judge Q&A)
├─ docs/                     architecture diagram (Excalidraw source, SVG/PNG, generator scripts)
├─ next.config.ts            serverExternalPackages + outputFileTracingIncludes (ships public/samples
│                            inside the /api/onboard/[id]/source and /api/c/[id]/trail functions)
├─ public/samples/{sarvam,amul}/   the demo companies' raw files: CSV, Tally XML, SQLite ERP,
│                                  contracts.json, finance-notes.md, manifest.json
├─ scripts/                  eval.ts · make-samples.ts · logos.mjs
├─ site/                     the teammate's separate marketing-site prototype (own Next app, own
│                            package.json; excluded from the app's tsconfig and eslint)
└─ src/
   ├─ proxy.ts               gives every browser a workspace cookie (boa_ws)
   ├─ app/                   routes (pages + API), globals.css, hq.css (office animations)
   ├─ components/            UI (see §7)
   ├─ lib/                   code shared by server and client
   │   ├─ catalog.ts         categories, interview, connectors, rule library, case kinds
   │   ├─ client.ts          api() fetch helper, useCompany() live polling hook, types
   │   ├─ format.ts          inr / inrShort / num / ago / cn
   │   ├─ logos.ts           connector brand marks (generated)
   │   └─ words.ts           plain-language labels for audit actions, actors, rules
   └─ server/                everything that touches the database or the LLM (see §5)
```

---

## 5. Server, module by module

| File | Responsibility |
|---|---|
| `db.ts` | libSQL client, schema (`CREATE TABLE IF NOT EXISTS` on first open, plus `ALTER TABLE` for later columns), and async helpers `all / get / run / batch`. All helpers are **async**. |
| `session.ts` | `workspace()` reads the `boa_ws` cookie. `canSee(companyId)` returns true for demo companies or when the owner matches. |
| `http.ts` | `handle()` wraps every API route: boots, enforces `canSee` for any `[id]` route (404 otherwise), and maps `Denied` to 403. |
| `queries.ts` | `boot()`, `companies(owner)`, `snapshot()` (everything the workspace shows, read in parallel), `workItemDetail()`, `graph()`, `auditLog()`. |
| `archetypes.ts` | **The role catalog**: 42 archetypes in groups Core / Payables / Receivables / Tax & compliance / Treasury / Close & reporting / Industry. Each has `tools`, `handles` (case kinds where it does the core check), `keywords` (for routing questions), `categories` (which company types it suits) and a standing `duty`. Also `PIPELINES` (roles per case kind) and `KIND_LABEL`. |
| `gateway.ts` | `authorize()`: **every write goes through here.** Checks the actor has the tool, that agents never `approve`, maker ≠ checker, money limits, and that any cited policy exists and is approved. Denials are audited, then thrown. |
| `audit.ts` | Append-only, SHA-256 hash chain per company. A unique index on `(company_id, prev_hash)` plus retry keeps the chain linear across serverless instances, and triggers block UPDATE/DELETE. `verifyChain()`. |
| `bus.ts` | Events table (`emit`, `eventsAfter`, pruning). The client polls it; there are no websockets. |
| `runtime.ts` | The agent engine. `detect()` opens cases. `pump(companyId, budgetMs)` advances due work items (lease-guarded, so two instances never run the same step) and runs the demo feeds. Also `advance()` (stage machine), `decide()` (rulebook), approvals, `yes_but` rework, `maybeLearn()` (corrections → proposed rule), `decidePolicy()` and `createPolicy()`. |
| `domain/records.ts` | Canonical record kinds (`CANONICAL`), a per-company in-memory snapshot (`loadRecords` must be awaited before checks), and `upsertStmts` / `upsertRecord`. |
| `domain/checks.ts` | **The deterministic finance logic.** `gather()` collects the source records for a case, `check()` returns a `Finding`, and `triggerFor()` decides which records start which case kind. Case kinds: `gpu_invoice`, `api_billing`, `itc_risk`, `three_way`, `duplicate_invoice`, `scheme_claim`, `milk_bill`, `freight`. |
| `connectors.ts` | Reads files, sheets and databases into tables. Maps columns to a canonical kind (heuristic first, LLM if unsure), imports rows (adding `_file` and `_row` for the evidence trail), and grows the knowledge graph from the data. `ingestRecords()` imports rows that are already canonical (sample exports) in a single batch. |
| `onboarding.ts` | `startCompany` (with category + owner), `research` (reads the website), `interviewState` / `answerQuestion` (fixed questions → graph nodes, deterministic), `proposeTeam` (data + answers + category), `minePolicies` (rules from answers and past payables), `finish`. |
| `llm.ts` | NIM client: `chat()` and `json()` (zod-validated, tolerant parsing, dedupes repeated replies). Returns `null` when there's no key or it fails, and callers fall back. |
| `books.ts`, `finance-context.ts` | Facts for the Ask box. `financePack` (from `sim/finance.ts`) simulates 12 months of P&L, balance sheet, cash flow, AR/AP ageing, budget, tax and KPIs for the demos. `financeBrief()` picks the sections a question needs and passes **pre-formatted** figures, so the model quotes them and never does arithmetic. |
| `sim/companies.ts` | Demo seeds: sources, agents, knowledge graph, base records, live feed batches, scenarios, answer keys, history, precedents, policies. |
| `sim/seed.ts` | `seedCompany` (one atomic batch), `ensureSeeded` (lease-guarded), `wipeStmts`, `addAgent`. |
| `sim/generic.ts` | `samplePack(category)`: a sample export for any onboarded company (POs, GRNs, bills, GSTR-2B, history and, for physical-goods companies, freight) with planted problems. `genericScenarios()`: "Run a scenario" events for onboarded companies. |

### Data model (main tables)
`companies` (now with `owner`, `category`) · `sources` · `records` (unique per company/kind/ext_id) · `kg_nodes` / `kg_edges` · `agents` · `work_items` (status `QUEUED → WORKING → NEEDS_YOU → DONE`, plus `stage`, `state` JSON with `finding` / `decision` / `resolution`) · `steps` · `handoffs` · `approvals` · `policies` (`PROPOSED / APPROVED / REJECTED`) · `corrections` · `audit_log` · `messages` (interview answers, Ask history, letters) · `feeds` · `ledger` · `events` · `leases` · `meta`.

### Rules (policies)
`params.mode` is one of:
- `accept_below`: accept differences up to `value`.
- `auto_execute_below`: act without asking up to `value`.
- `grace_pct`: scheme-claim grace; can also set `auto_limit`.
- `always_ask`: a person decides; optionally only above `value`.
- `note`: guidance with bullet points. It is shown and cited, but it doesn't change decisions.

Decision order inside `decide()`: `always_ask` first, then tolerance rules (`grace_pct`, `accept_below`), then `auto_execute_below`. Small differences are therefore *accepted*, not settled. Rules come from onboarding answers, past books, learned corrections, the **library** (`RULE_LIBRARY` in `lib/catalog.ts`) or the **builder** in the Rulebook tab (`POST /api/c/[id]/policies`).

### API (all under `src/app/api`, all wrapped in `handle()`)

| Route | Method | Purpose |
|---|---|---|
| `/companies` | GET | Companies visible to this workspace. |
| `/onboard` | POST | Start a company (`name`, `category` required). |
| `/onboard/[id]/research` | POST | Read the website, add inferred nodes. |
| `/onboard/[id]/source` | POST | Ingest: multipart files, `{sheet}`, `{db}`, `{notes}`, `{pack}` (demo files) or `{sample: connectorId}`. |
| `/onboard/[id]/interview` | GET / POST | Question list with answers / answer `{qid, values, other}`, which returns the effect sentence. |
| `/onboard/[id]/team` | POST | Proposed team (whole catalog with `recommended` / `required` / `reason`) + starting rules. |
| `/onboard/[id]/finish` | POST | Hire `agents` (archetype ids), approve `policies`, open the first cases. |
| `/c/[id]/state` | GET | The workspace snapshot. |
| `/c/[id]/events?after=N` | GET | Runs `pump()` inline, then returns new events. The client polls this every ~1.2 s, **which is what keeps agents moving on serverless.** |
| `/c/[id]/work-items/[wi]` | GET | Case detail: steps, approvals, handoffs, messages, audit. |
| `/c/[id]/trail?kind=&ext=` | GET | Evidence trail for one record: fields, source, and the exact file + row (for demos, found by searching `public/samples/<id>/`). |
| `/c/[id]/approvals/[ap]` | POST | `approve` / `reject` / `yes_but` with a note. |
| `/c/[id]/policies` | POST | Create a rule (library template or builder). |
| `/c/[id]/policies/[pid]` | POST | Approve or turn off a rule. |
| `/c/[id]/ask` | GET / POST | Ask the team. The question is routed to the hired agent whose keywords match. |
| `/c/[id]/simulate` | POST | `{scenarioId}` (demo or generic) or `{text}` (LLM builds the records). |
| `/c/[id]/graph`, `/audit`, `/guardrail`, `/reset` | — | Knowledge graph, audit log + chain check, "test the guardrails", reseed a demo. |

---

## 6. Onboarding, in detail

1. **Company.** Name, your name, optional website and one-liner, and one of **13 categories** (`CATEGORIES` in `lib/catalog.ts`): SaaS, Agency, AI lab, D2C, FMCG, Dairy/agri, Manufacturing, Logistics, Fintech, Healthcare, Retail, Education, Real estate. The category drives the questions, sample data, teammate suggestions and rule library. The company is stored with `owner = boa_ws cookie`.
2. **Connect data.** A grid of 20 connectors (`CONNECTORS`):
   - **Live:** Google Sheets (public link), Postgres / MySQL / SAP (read-only connection string).
   - **Export:** every other app; the dialog says where to find the export in that app.
   - **Use sample:** any connector can load a sample export shaped for the category (`samplePack`), labelled "(sample export)". This lets a judge with no data see the team work.
   - Also: drop any file, paste notes, or (for the demo replays) load the Sarvam/Amul file pack.
3. **Questions.** `interview(category, parties)` returns 11 fixed questions (12 when suppliers were found in the data: one asks which of the suppliers it found are MSME):
   - revenue, costs, systems, banks, pains (each pain maps to agents)
   - approver, act-alone limit, materiality, GST behaviour, close length
   - **No LLM is involved**, so the same answer always gives the same graph nodes, hires and drafted rules. Each answer returns one sentence saying what it changed. The demo replays have "Answer as Sarvam/Amul would".
4. **Your team.** `proposeTeam()` ranks every archetype allowed for the category:
   - 100: steward and controls lead (always included).
   - 90: roles the data's case kinds need (shown as "needed for your data", can't be unticked).
   - 70: roles your answers asked for, with the reason quoted.
   - Category specialists are **never** suggested outside their categories unless the data requires them. This is what stops a GPU auditor being suggested for a SaaS agency.
   - Starting rules from the answers and past books can be ticked into force.

**Privacy model.** `src/proxy.ts` sets an httpOnly `boa_ws` cookie on the first visit. `companies()` returns demo companies plus only those owned by that cookie, and `handle()` 404s any `/api/c/[id]` or `/api/onboard/[id]` request for a company you don't own. Companies created before this existed have `owner = NULL` and are hidden.

---

## 7. Frontend

**Design system** (`src/app/globals.css`):
- **Colours:**
  - neutrals `--paper #f5f4ef`, `--panel #fff`, `--ink #111110`
  - `--lime` for the primary call to action, `--violet` as secondary, `--night` for dark sections
  - **semantic:** `--saffron` = needs you, `--teal` = working, `--leaf` = done/recovered, `--rose` = problem
- **Type:** Inter Tight for display (`.font-display`, or `style={{ fontFamily: "var(--font-display)" }}`), Geist for body, Geist Mono for `.mono-label` eyebrows, and Instrument Serif italic (`.font-serif-i`) for single accent words.
- **Visual references** were Ramp, Mercury, Numeric, Factory and Unicorn Studio, for layout patterns only; no assets were copied.

| Component | What it renders |
|---|---|
| `landing/landing.tsx`, `landing/ui.tsx` | The landing page and its `Reveal` / `CountUp` / `Eyebrow` helpers. Figures on it come from the demo data; keep them true (§9). |
| `onboarding.tsx` | The four onboarding steps, the connector dialog and the team picker. |
| `workspace.tsx` | Workspace shell: header tabs, right pane, mobile bottom nav. |
| `canvas/live-office.tsx` | **Agents tab, left pane (pixel theme)**: the live pixel office built on the `hq/` scene. Agents sit at desks, walk papers to each other on handoffs, queue at your desk when they need approval, and cheer when a case closes. Driven by the real snapshot. |
| `canvas/ascii-office.tsx` | The same live office as a character grid, used when the ASCII theme is on. |
| `canvas/office.tsx` | The earlier office-floor view (desks grouped by function). **No longer imported**; safe to delete. |
| `theme.tsx` | `useTheme()` / `ThemeToggle`: pixel or ASCII theme, stored in `localStorage` (`boa-theme`) and shared across tabs. |
| `mascot.tsx` | **Bo**, boa's pixel boa-constrictor mascot (`BoaMascot`), `AsciiBoa` for the ASCII theme, and `PixelMouse` for the landing story. |
| `command-panel.tsx` | **Agents tab, right pane**: stats, a Results / Conversation toggle, and a command bar with **Ask the team** and **Run a scenario**. |
| `case-panel.tsx` | Case detail: finding table, which source wins, citations, approval box, letter, **Evidence trail** (outcome → rule → clauses → each record → file and row, expandable to the raw row), the team chat and the case audit. |
| `graph/kg-graph.tsx` (+ `force-impl.tsx`) | Force-directed knowledge graph in the style of the BlinkBrain RCA graph: lit spheres coloured by type, label pills, hover-to-focus, search, a show/hide legend, a selection card, zoom and fit. `withAgents()` overlays hired agents on the processes they own. Used in onboarding (compact) and the Knowledge graph tab. |
| `views.tsx` | **Board** (Trello-style lists with search and filters), **Rulebook** (in force / library / builder), **Audit**, **AgentPanel**, **KnowledgeGraph** tab. |
| `pixel.tsx` | boa's own 16×16 pixel employees. Known roles have fixed looks; any other role gets a stable look in its own colour. Moods: idle, working, waiting, walking, cheer, nod. |
| `bits.tsx` | `Logo`, `AgentAvatar`, `Dot`, `StatusChip`. |
| `connector-mark.tsx` | Brand logo tile, or a monogram tile when no logo is available. |
| `hq/**` | The `/office` scene, ported from the teammate's `site/` prototype, using boa's sprites. |
| `sidebar.tsx` | Now only provides `Ask`, which the case panel uses. |

**Live updates:** `useCompany(id)` in `lib/client.ts` polls `/events` every ~1.2 s while the tab is visible and refetches the snapshot when something changes (or every 15 s). There are no websockets and no SSE, by design: it has to work on serverless.

**Mobile:** under 768 px the workspace has a bottom nav (Agents / Command / Board / Graph / Rules / Audit) and the right pane goes full screen. The landing works down to 375 px with no sideways scroll.

---

## 8. The demo data and the eval

- The seeds in `sim/companies.ts` hold **answer keys**: the expected outcome and amount for every planted case. `npm run eval` checks them, for example:
  - Sarvam: YTA-2611-L4 ₹18,60,000 billed after the node was shut down (asks you), Meridian Bank ₹5,10,000 unbilled usage (asks), a duplicate bill ₹9,91,200 (asks), E2E ₹39,200 (accepted by rule).
  - Amul: a scheme claim of 2,400 cases against 1,650 sold, ₹63,750 (asks); freight ₹1,59,300 (asks); plus the learning loop (two corrections lead to a proposed rule).
- `financePack` makes 12 months of consistent books per demo company. It throws if a balance sheet doesn't balance.
- Live feeds drip new records into the demos every ~9 s while someone is watching.

---

## 9. Rules for changing this code

1. **Money logic is deterministic code.** The LLM only writes words (explanations, letters, answers) and helps map columns. Never let a model compute an amount, pick a winner between sources or approve anything.
2. **Every write goes through `authorize()`.** Agents never get the `approve` tool. Don't add bypasses.
3. **Keep the LLM optional.** Every `chat()` / `json()` call needs a fallback for `null`.
4. **Database helpers are async.** Always `await` them, and `await loadRecords(companyId)` before calling anything in `domain/checks.ts`.
5. **Serverless-safe.** No in-memory state that must survive between requests, no background timers. Work advances inside `/events` via `pump()`, guarded by leases.
6. **Respect workspace privacy.** New `/api/c/[id]` or `/api/onboard/[id]` routes must use `handle()` so `canSee` applies.
7. **Nothing fake on screen.** Figures shown as real (landing cards, stats, examples) must come from the demo data or the eval; if a figure isn't in the data, use words. Simulated companies keep their disclaimer.
8. **No third-party art.** Use boa's own pixel employees. Connector logos come only from `src/lib/logos.ts` (Simple Icons, CC0). Brands that withdrew their marks (Microsoft, Oracle, Amazon, Salesforce) stay as monograms.
9. **Plain language in the UI.** No internal ids, JSON or hashes shown to users except in the audit view; use `lib/words.ts` labels.
10. **Before you say it works:** `npm run typecheck && npm run lint && npm run build && npm run eval` (24/24), then look at the change in a browser.
11. **Secrets:** never commit `.env*`, `data/` or `.vercel/`, and never print keys. Rotate any key pasted into a chat.
12. **Commits** end with the co-author line your tooling requires. Don't push or deploy unless asked.

---

## 10. Known gaps

- Parts of `README.md` still describe the older LLM-driven interview; this file is current.
- `src/components/canvas/office.tsx` is dead code since the live office replaced it.
- An uploaded purchase-invoice CSV that has a PO column can be mapped as purchase orders instead of bills.
- Only Google Sheets and Postgres/MySQL/SAP connect live. The other connectors import an export file (or a labelled sample export); none use OAuth yet.
- Many of the 42 roles have no case pipeline of their own. They show their standing duty and answer questions routed to them, but only the roles listed in `PIPELINES` work cases.
- `site/` duplicates the landing and could be removed once nobody needs the prototype.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->
