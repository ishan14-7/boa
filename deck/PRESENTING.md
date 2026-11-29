# Presenting boa (5½ minutes)

Judging order: **problem → solution → live demo → technical → impact.** The deck (12 slides) tells it as a story: a pantry, some mice, and a boa.

## Before you walk on (2 minutes)
- [ ] Run it locally with the model on: put `NVIDIA_API_KEY=...` in `.env.local` (git-ignored), then `npm run dev` and open `/c/amul`. Or use the deployed site.
- [ ] Press **Reset demo**, then wait about 40 seconds so 3+ decisions are waiting and a few agents are busy.
- [ ] Have the deck (`deck/boa-deck.pdf`) full screen in one window and the browser in another. Keep `deck/boa-demo.mp4` ready as a fallback.
- [ ] Check that `Shree Krishna Distributors, ₹63.8K` is in the right-hand list.

## Timeline

| Time | Slide | Say | Do |
|---|---|---|---|
| 0:00–0:30 | **1–2 · Cover, pantry** | "This is boa, and that's Bo. Let me tell you a very short story. A farmer kept grain in a barn. Every night a few mice took a few kernels. Never enough to notice. Never stopping." | Cover, then slide 2. Smile, pause. |
| 0:30–1:00 | **3 · Problem** | "In finance, the mice have invoices. A duplicate bill, a milk bill above the lab test, freight with no trip behind it, GST credit stuck. Each is a few lakh. They live in four or five systems, so checking is manual, and the leak is silent." | Slide 3 |
| 1:00–1:30 | **4 · Bo** | "Enter Bo. She doesn't eat the grain. She watches every corner, she never touches the grain, and she tells the farmer first. That is boa: agents read everything, can't approve anything, and ask you first." | Slide 4 |
| 1:30–4:00 | **5–7 · Live demo** | See below | Switch to the browser (slides 5 and 7 are the backup if the site fails) |
| 4:00–4:45 | **8–10 · Architecture and code** | "Plain English: data comes in, agents work it, and everything passes one gate and is written in ink." Slide 9: "the math is plain arithmetic, no model." Slide 10: "the whole guardrail model fits on one screen." | 15 seconds each |
| 4:45–5:15 | **11 · Stack and proof** | "Code does the math, the model does the talking, a test suite keeps both honest. 24 of 24 on planted cases. It proves the plumbing, not model judgement." | Slide 11 |
| 5:15–5:40 | **12 · Impact** | Originality, practical value, impact. "Trust is the product." End on the link. | Slide 12 |

Cut if you're short on time: slide 9 or 10 (the notes cover them in a sentence), and the ASCII flip in the demo.

## The demo (about 2½ minutes)

| # | On screen | Say |
|---|---|---|
| 1 | `/c/amul`: the pixel office. Hover a few desks. | "A simulated dairy. Eight agents at their desks. When they work, they say what they're on." |
| 2 | Point at **Your desk · N waiting** and the agent standing there holding a paper. | "When something needs a human, the agent **walks to my desk**. Agents can never approve." |
| 3 | Click **[ ] ascii** in the top bar, wait two seconds, click it again. | "Same office, same live data, as a terminal. One click." *(optional, 10 seconds)* |
| 4 | Click **Shree Krishna Distributors, ₹63.8K**. Scroll. | "Claimed 2,400 cases, the sales system shows 1,650. **₹63,750 not supported**, and it tells me which source it trusted and why." |
| 5 | Click **Yes, but…** Type: *Yes, but give them 5% grace. The DMS misses van sales.* Press **Send to agent**. | "I don't approve or reject. I say yes-but in plain words. The team reworks the plan and drafts the letter." |
| 6 | Open **Rulebook**, click **Approve rule**. | "Second time I made that call, so it proposed a **rule**. I approve it. Next time this settles itself." |
| 7 | Open **Audit trail**, click **Test the guardrails**. | "Now I make the agents misbehave. Approve their own request. Post without the tool. Cite a policy that doesn't exist. **Refused, and logged.**" |
| 8 | (If time) Ask box: *Which distributors over-claim most?* | "I can ask the books a question." |

**If something breaks:** say "let me show you the recording", play `boa-demo.mp4`, and keep talking over it.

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
