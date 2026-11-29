# Presenting boa (5½ minutes)

Judging order: **problem → solution → live demo → technical → impact.** The deck and this script follow it.

## Before you walk on (2 minutes)
- [ ] Open the live site and the deck (PDF, full screen) side by side. Have `deck/boa-demo.mp4` open as a fallback.
- [ ] On `/c/amul`, press **Reset demo**, then wait about 40 seconds. You want **3 or more decisions waiting** and a few agents busy.
- [ ] Check the screen share, volume off on the video, and that `Shree Krishna Distributors … ₹63.8K` is in the right-hand list.
- [ ] If the venue wifi is bad, run it locally (`npm run dev`, then `/c/amul`) or play the video.

## Timeline

| Time | Slide | Say | Do |
|---|---|---|---|
| 0:00–0:35 | **2 · Problem** | Intro script: "Every finance team spends its day asking one thing: do the numbers agree?…" | Slide 2, then slide 3 on "duplicate bills, overcharges, stuck tax credit" |
| 0:35–1:00 | **4 · Solution** | "boa is a board of agents. It learns your company, forms the team it needs, finds money that is leaking, and **asks before it acts**." Point to the four cards. | Slide 4, then slide 5 |
| 1:00–3:50 | **5 · Live demo** | See below | Switch to the browser. Slides 6–10 are the backup if the site fails. |
| 3:50–4:25 | **11 · Architecture** | "Top to bottom: the controller and app, the runtime, then **one gateway** every write must pass, a hash-chained audit log, and a database. The model is dashed because it is optional." | Back to the deck, slide 11 |
| 4:25–5:00 | **12–13 · Code** | Slide 12: "money math is plain arithmetic, no model." Slide 13: "the whole guardrail model fits on one screen." | Slides 12 and 13, 15 seconds each |
| 5:00–5:25 | **14–15 · Tech and proof** | Stack and NIM model in one line. "24 of 24 on planted cases. It proves the plumbing, not model judgement." | Slides 14, 15 |
| 5:25–5:45 | **16 · Impact** | Originality, practical value, impact, and the next step | Slide 16, finish on the link |

Cut if you are short on time: slides 3, 9, 10 and 14 (the notes on each cover them in a sentence).

## The demo (about 3 minutes)

| # | On screen | Say |
|---|---|---|
| 1 | `/c/amul`: the pixel office. Hover a few desks. | "This is a simulated dairy. Eight agents at their desks: a data steward, a payables matcher, a milk-procurement auditor. When they're working, they say what they're on." |
| 2 | Point at **Your desk · N waiting** and the agent standing there holding a paper. | "When something needs a human, the agent **walks to my desk**. The agents never approve anything themselves." |
| 3 | Click **Shree Krishna Distributors, ₹63.8K** in the right panel. Scroll down. | "The distributor claimed 2,400 cases. The system that records real sales shows 1,650. **₹63,750 isn't supported**, and it tells me *which source it trusted and why*. Every number traces back to a file." |
| 4 | Click **Yes, but…** Type: *Yes, but give them 5% grace. The DMS misses van sales.* Press **Send to agent**. | "I don't have to approve or reject. I say **yes, but** in plain words. The team reworks the plan, and drafts the credit note and the letter." |
| 5 | Open **Rulebook**. Click **Approve rule** on the proposed 5% grace rule. | "That was the second time I made the same call, so the Controls Lead proposed a **rule**. Only rules I approve are ever used. From now on this kind of claim settles on its own." |
| 6 | Open **Audit trail**, click **Test the guardrails**. | "Now I'll make the agents misbehave. Approve their own request. Post a ledger entry they have no tool for. Cite a policy that doesn't exist. **All refused, and all logged** in a hash-chained trail." |
| 7 | (If time) **Ask** box: *Which distributors over-claim most?* Or the **Knowledge graph** tab. | "I can also just ask the books a question." |

**If something breaks:** say "let me show you the recording", play `boa-demo.mp4`, and keep talking over it. Don't debug on stage.

## Say it in one line each
- **Problem:** the evidence for one payment sits in four or five systems, so checking is partial.
- **Solution:** an autonomous finance team that explains every call and asks before it acts.
- **Technical:** the model writes and explains; code does the money, the matching and the permissions.
- **Impact:** any company with records in more than one place, starting with Indian finance (GST, TDS, Tally).

## Do not say
- Any savings number. The data is simulated.
- "Tamper-proof against everyone." It's tamper-**evident**.
- "Production-ready." It's a working prototype.

---

# 10 questions to be ready for

**1. How is this different from RPA or a chatbot on top of your books?**
RPA follows scripts and breaks when records change. A chatbot answers questions but doesn't do the work. boa reconciles across sources, shows which source it trusted, drafts the action, and **waits for a person**. It also turns your corrections into rules.

**2. What stops an agent from making a wrong payment?**
A gateway enforces it in code: tool permissions per role, money limits, maker is not the checker, and cited policies must exist. Agents cannot approve at all. The eval checks that no agent ever approved anything.

**3. What does the AI actually do, and what is plain code?**
The model handles language: interview questions, column mapping, explanations, vendor letters, "yes, but" parsing, the Ask box. Matching, money math and permissions are deterministic code. Without an API key, every model step falls back to code, so the product still works end to end (the demo video runs that way).

**4. Is the data real?**
No. Sarvam AI and Amul are **simulated** scenarios, with made-up records, for realism only. Not affiliated with either. The connectors and logic are real and run on any files you bring.

**5. How do you know it's accurate?**
A scored eval on 20 planted cases across two companies: 24 of 24 checks, including the learning loop and the audit chain. It checks the plumbing against an answer key, **not model judgement**. The next step is a pilot on real, anonymised books.

**6. How does it learn, and could it learn something wrong?**
A correction becomes a precedent. Two of the same shape make the Controls Lead *propose* a rule with the evidence. Nothing takes effect until a person approves it, and you can turn a rule off.

**7. Security and privacy?**
Connectors are read-only. Each browser gets its own workspace, so a company you onboard is private to you; the demo companies are shared. Honest gap: this is a prototype with no sign-in or roles yet. Production needs SSO, role-based access and encryption at rest.

**8. How is the audit trail tamper-proof?**
Each entry is sealed with SHA-256 over itself and the one before, and the database rejects updates and deletes. That makes edits **evident** and verifiable. Someone with full database admin could still rewrite everything, so the next step is anchoring the chain externally.

**9. Will it work with the systems companies already have?**
It already reads CSV, Excel, PDF, Tally XML, JSON, Google Sheets and Postgres/MySQL/SQLite. Writing back (ledger postings, vendor emails) is simulated today and drafted and logged. Real posting would go through the same gateway and the same human OK.

**10. Who is the customer, and how would you make money?**
*(Not defined in the repo. Decide your own answer before you go on stage.)* A defensible framing: growing Indian companies with a small finance team and several systems, priced per company or per seat. Start with the pain they already feel: duplicate payments, overbilling and stuck GST credit.

**Likely follow-ups:** *Why NVIDIA NIM?* An OpenAI-compatible API with a strong open model, easy to swap. *Why India-first?* GST, GSTR-2B, TDS and Tally make reconciliation harder, and that is where the pain is concrete. *What's next?* Real ledger posting and vendor emails behind the same gateway, and a pilot with real books.
