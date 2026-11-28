/* eslint-disable @typescript-eslint/no-explicit-any */
import { z } from "zod";
import { inr } from "@/lib/format";
import { ARCHETYPES, KIND_LABEL, PIPELINES } from "./archetypes";
import { audit } from "./audit";
import { emit } from "./bus";
import { all, get, j, now, run } from "./db";
import { CANONICAL, loadRecords, records } from "./domain/records";
import { chat, json } from "./llm";
import { detect } from "./runtime";
import { triggerFor } from "./domain/checks";
import { addAgent } from "./sim/seed";
import { category, interview, type Question } from "@/lib/catalog";

const NODE_TYPES = ["company", "department", "role", "process", "vendor", "customer", "system", "policy", "metric", "fact"] as const;
const NodeType = z.string().transform((t) => ((NODE_TYPES as readonly string[]).includes(t?.toLowerCase()) ? t.toLowerCase() : "fact") as (typeof NODE_TYPES)[number]);
const asObj = (fallbackKey: string) => (v: unknown) => (typeof v === "string" ? { [fallbackKey]: v } : v);
const capped = <T extends z.ZodTypeAny>(item: T, n: number) => z.array(item).nullish().transform((a) => (a ?? []).slice(0, n));
const slug = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 40) || "x";

/* ------------------------------------------------------------------ start */

export async function startCompany(input: { name: string; website?: string; about?: string; controller?: string; category?: string }, owner: string) {
  let id = slug(input.name);
  if (["sarvam", "amul"].includes(id) || await get("SELECT id FROM companies WHERE id = ?", id)) id = `${id}-${Math.random().toString(36).slice(2, 6)}`;
  const cat = category(input.category);
  await run(
    "INSERT INTO companies (id, name, tagline, industry, profile, simulated, onboarded, controller, created_at, owner, category) VALUES (?,?,?,?,?,?,?,?,?,?,?)",
    id, input.name, input.about ?? "", cat?.label ?? "", JSON.stringify({ website: input.website ?? "", about: input.about ?? "", summary: input.about ?? "", category: cat?.id }), 0, 0, input.controller?.trim() || "You", now(), owner, cat?.id ?? null,
  );
  await addNode(id, { id: "co", type: "company", label: input.name, detail: input.about }, "confirmed", "you");
  if (cat) await addNode(id, { id: "f-category", type: "fact", label: cat.label, detail: cat.blurb }, "confirmed", "you", "co", "is a");
  if (input.about) await addNode(id, { id: "f-about", type: "fact", label: input.about.slice(0, 80), detail: input.about }, "confirmed", "you", "co", "is");
  await audit(id, "human:controller", "start_onboarding", id, { name: input.name, website: input.website });
  return id;
}

async function addNode(companyId: string, n: { id: string; type: string; label: string; detail?: string | null }, status: string, origin: string, linkTo?: string, label?: string) {
  await run("INSERT OR IGNORE INTO kg_nodes (id, company_id, type, label, detail, status, origin, created_at) VALUES (?,?,?,?,?,?,?,?)", n.id, companyId, n.type, n.label, n.detail ?? null, status, origin, now());
  if (linkTo && linkTo !== n.id) await run("INSERT OR IGNORE INTO kg_edges (company_id, src, dst, label) VALUES (?,?,?,?)", companyId, linkTo, n.id, label ?? "has");
}

/* ------------------------------------------------------------------ research */

export async function research(companyId: string) {
  const c = await get<any>("SELECT * FROM companies WHERE id = ?", companyId);
  const p = j<any>(c.profile, {});
  let text = "";
  if (p.website) {
    try {
      const url = /^https?:\/\//.test(p.website) ? p.website : `https://${p.website}`;
      const r = await fetch(url, { signal: AbortSignal.timeout(9000), headers: { "user-agent": "boa-onboarding/0.1" } });
      const html = await r.text();
      const title = html.match(/<title[^>]*>([^<]*)/i)?.[1] ?? "";
      const desc = html.match(/<meta[^>]+name=["']description["'][^>]+content=["']([^"']*)/i)?.[1] ?? "";
      text = `${title}\n${desc}\n${html.replace(/<script[\s\S]*?<\/script>|<style[\s\S]*?<\/style>/gi, " ").replace(/<[^>]+>/g, " ").replace(/\s+/g, " ")}`.slice(0, 6000);
    } catch {
      /* unreachable site */
    }
  }
  const out = await json(
    z.object({ industry: z.string().nullish(), summary: z.string().nullish(), facts: capped(z.preprocess(asObj("label"), z.object({ type: NodeType.catch("fact"), label: z.string(), detail: z.string().nullish() })), 10) }),
    `You research a company before a finance onboarding interview. From the text, infer industry, a one-sentence summary of how it makes and spends money, and up to 10 facts as typed entities. Only what the text supports. Shape: {"industry": "...", "summary": "...", "facts": [{"type": "process|vendor|customer|system|department|role|metric|fact", "label": "short name", "detail": "..."}]}`,
    JSON.stringify({ name: c.name, about: p.about, website: p.website, text }),
    700,
  );
  const inferred: any[] = [];
  if (out) {
    await run("UPDATE companies SET industry = ?, profile = ? WHERE id = ?", out.industry, JSON.stringify({ ...p, summary: out.summary, industry: out.industry }), companyId);
    for (const f of out.facts) {
      const id = `inf-${slug(f.label)}`;
      await addNode(companyId, { id, type: f.type, label: f.label, detail: f.detail ?? null }, "inferred", "research", "co", "inferred");
      inferred.push({ id, ...f });
    }
  } else if (text) {
    const title = text.split("\n")[0].trim();
    const desc = text.split("\n")[1]?.trim();
    if (desc || title) {
      await addNode(companyId, { id: "inf-site", type: "fact", label: (desc || title).slice(0, 80), detail: `From ${p.website}` }, "inferred", "research", "co", "inferred");
      inferred.push({ label: desc || title });
    }
  }
  await emit(companyId, { type: "changed" });
  return { inferred, summary: out?.summary ?? null, industry: out?.industry ?? null };
}

/* ------------------------------------------------------------------ data summary */

export async function dataSummary(companyId: string) {
  await loadRecords(companyId);
  const kinds = await all<{ kind: string; n: number }>("SELECT kind, COUNT(*) n FROM records WHERE company_id = ? GROUP BY kind", companyId);
  return kinds.map((k) => {
    const recs = records(companyId, k.kind).slice(0, 400);
    const party = ["provider", "vendor", "customer", "distributor", "society", "transporter", "counterparty"].find((f) => recs.some((r) => r.data[f]));
    const parties = party ? [...new Set(recs.map((r) => r.data[party]).filter(Boolean))].slice(0, 6) : [];
    return { kind: k.kind, label: CANONICAL[k.kind]?.label ?? k.kind, count: k.n, parties };
  });
}

/* ------------------------------------------------------------------ interview */

type Answer = { qid: string; values: string[]; other?: string };

async function companyCat(companyId: string) {
  const c = await get<any>("SELECT * FROM companies WHERE id = ?", companyId);
  return { c, cat: category(c?.category ?? j<any>(c?.profile, {}).category) };
}

async function answersOf(companyId: string): Promise<Answer[]> {
  return (await all<any>("SELECT meta FROM messages WHERE company_id = ? AND scope = 'onboarding' AND role = 'user' ORDER BY id", companyId)).map((m) => j<Answer>(m.meta, { qid: "", values: [] })).filter((a) => a.qid);
}

/** Suppliers seen in the data, for the micro question that names them. */
async function partiesInData(companyId: string) {
  const data = await dataSummary(companyId);
  return [...new Set(data.filter((d) => ["purchase_invoice", "po", "gpu_invoice_line", "freight_invoice", "milk_bill"].includes(d.kind)).flatMap((d) => d.parties))];
}

/** The fixed question list for this company, with what's been answered. */
export async function interviewState(companyId: string) {
  const { cat } = await companyCat(companyId);
  const questions = interview(cat?.id, await partiesInData(companyId));
  const answers = await answersOf(companyId);
  const byQ = new Map(answers.map((a) => [a.qid, a]));
  return { category: cat?.id ?? null, questions: questions.map((q) => ({ ...q, answer: byQ.get(q.id) ?? null })), done: questions.every((q) => byQ.has(q.id)) };
}

const label = (q: Question, v: string) => q.options.find((o) => o.id === v)?.label ?? v;

/** Store one answer and turn it into graph nodes. Same answer → same nodes, every time. */
export async function answerQuestion(companyId: string, qid: string, values: string[], other?: string) {
  const { cat } = await companyCat(companyId);
  const q = interview(cat?.id, await partiesInData(companyId)).find((x) => x.id === qid);
  if (!q) throw new Error("Unknown question");
  const picked = values.filter((v) => q.options.some((o) => o.id === v));
  if (!picked.length && !other?.trim()) throw new Error("Pick at least one option");
  await run("DELETE FROM messages WHERE company_id = ? AND scope = 'onboarding' AND role = 'user' AND json_extract(meta, '$.qid') = ?", companyId, qid);
  const text = [...picked.map((v) => label(q, v)), ...(other?.trim() ? [other.trim()] : [])].join(", ");
  await run("INSERT INTO messages (company_id, scope, role, author, content, meta, created_at) VALUES (?,?,?,?,?,?,?)", companyId, "onboarding", "user", "you", text, JSON.stringify({ qid, values: picked, other: other?.trim() || undefined }), now());

  const before = new Set((await all<any>("SELECT id FROM kg_nodes WHERE company_id = ?", companyId)).map((n) => n.id));
  const labels = [...picked.map((v) => label(q, v)), ...(other?.trim() ? [other.trim()] : [])];
  const hub = (id: string, type: string, l: string, verb: string) => addNode(companyId, { id, type, label: l }, "confirmed", "interview", "co", verb);
  const leaf = async (hubId: string, type: string, l: string, verb: string, detail?: string) => addNode(companyId, { id: `${hubId}-${slug(l)}`, type, label: l, detail }, "confirmed", "interview", hubId, verb);
  switch (qid) {
    case "revenue":
      await hub("t-revenue", "process", "How money comes in", "earns via");
      for (const l of labels) await leaf("t-revenue", "process", l, "via");
      break;
    case "costs":
      await hub("t-costs", "process", "Where money goes", "spends on");
      for (const l of labels) await leaf("t-costs", "process", l, "on");
      break;
    case "systems":
      for (const l of labels) await addNode(companyId, { id: `sys-${slug(l)}`, type: "system", label: l, detail: "Books kept here" }, "confirmed", "interview", "co", "records in");
      break;
    case "banks":
      for (const l of labels) await addNode(companyId, { id: `bank-${slug(l)}`, type: "bank", label: l, detail: "Bank account" }, "confirmed", "interview", "co", "banks with");
      break;
    case "pains":
      await hub("t-pains", "risk", "Where money leaks", "loses money at");
      for (const l of labels) await leaf("t-pains", "risk", l, "risk");
      break;
    case "approver":
      await addNode(companyId, { id: "role-approver", type: "role", label: labels[0], detail: "Approves payments and disputes" }, "confirmed", "interview", "co", "approved by");
      await run("UPDATE kg_nodes SET label = ? WHERE company_id = ? AND id = 'role-approver'", labels[0], companyId);
      break;
    case "limit": {
      const v = Number(picked[0] ?? 0);
      await upsertNode(companyId, "pol-limit", "policy", v ? `Ask above ${inr(v)}` : "Always ask before acting", "Agents act on their own below this", "role-approver");
      break;
    }
    case "materiality": {
      const v = Number(picked[0] ?? 0);
      await upsertNode(companyId, "pol-materiality", "policy", v ? `Ignore differences under ${inr(v)}` : "Chase every difference", "Materiality", "co");
      break;
    }
    case "gst":
      await upsertNode(companyId, "pol-gst", "policy", labels[0], "When a supplier hasn’t filed GST", "co");
      break;
    case "msme":
      for (const v of picked.filter((x) => x !== "none")) {
        const vid = (await get<any>("SELECT id FROM kg_nodes WHERE company_id = ? AND type = 'vendor' AND label = ?", companyId, v))?.id ?? `v-${slug(v)}`;
        await addNode(companyId, { id: vid, type: "vendor", label: v }, "confirmed", "interview", "co", "pays");
        await run("UPDATE kg_nodes SET detail = 'MSME: pay within 45 days' WHERE company_id = ? AND id = ?", companyId, vid);
        await addNode(companyId, { id: "pol-msme", type: "policy", label: "MSME: pay within 45 days", detail: "Sec 43B(h)" }, "confirmed", "interview", "co", "follows");
        await run("INSERT OR IGNORE INTO kg_edges (company_id, src, dst, label) VALUES (?,?,?,?)", companyId, vid, "pol-msme", "covered by");
      }
      break;
    case "close":
      await upsertNode(companyId, "m-close", "metric", `Close takes ${labels[0].toLowerCase()}`, "Month-end close", "co");
      break;
  }
  await emit(companyId, { type: "changed" });
  const added = (await all<any>("SELECT * FROM kg_nodes WHERE company_id = ?", companyId)).filter((n) => !before.has(n.id));
  return { added, effect: effectOf(qid, picked, labels, cat?.id) };
}

async function upsertNode(companyId: string, id: string, type: string, l: string, detail: string, linkTo: string) {
  await addNode(companyId, { id, type, label: l, detail }, "confirmed", "interview", linkTo, "follows");
  await run("UPDATE kg_nodes SET label = ?, detail = ? WHERE company_id = ? AND id = ?", l, detail, companyId, id);
}

/** One plain sentence: what this answer changes. */
function effectOf(qid: string, picked: string[], labels: string[], catId?: string) {
  const team = hireFromAnswer(qid, picked, labels, catId).map((a) => ARCHETYPES.find((x) => x.id === a)?.name).filter(Boolean);
  const hires = team.length ? `I’ll add ${[...new Set(team)].join(", ")} to your team.` : "";
  switch (qid) {
    case "limit": return Number(picked[0]) ? `Rule drafted: agents act on their own up to ${inr(Number(picked[0]))} and ask you above it.` : "Rule drafted: agents always ask you before acting.";
    case "materiality": return Number(picked[0]) ? `Rule drafted: differences under ${inr(Number(picked[0]))} are accepted and logged, not disputed.` : "Every difference will be chased.";
    case "approver": return `Every approval will go to the ${labels[0]}. Agents can’t approve anything themselves.`;
    case "gst": return `The GST desk will “${labels[0].toLowerCase()}” when a bill is missing from GSTR-2B.`;
    case "msme": return picked.includes("none") ? "No MSME rules needed." : `${picked.length} supplier(s) marked MSME; their bills are never held in full.`;
    default: return hires || "Added to your company map.";
  }
}

/** Which agents an answer calls for. Deterministic: option → agents. */
function hireFromAnswer(qid: string, picked: string[], labels: string[], catId?: string): string[] {
  const cat = category(catId);
  const text = labels.join(" ").toLowerCase();
  const out: string[] = [];
  if (qid === "pains") for (const p of picked) out.push(...(cat?.pains.find((x) => x.id === p)?.agents ?? []));
  if (qid === "banks" && picked.length) out.push("bank_recon");
  if (qid === "close" && !/under 3/i.test(text)) out.push("close_coordinator");
  if (qid === "gst") out.push("tax_compliance");
  if (qid === "msme" && !picked.includes("none")) out.push("tax_compliance");
  if (qid === "revenue" || qid === "costs") {
    const map: [RegExp, string][] = [
      [/usage/, "revenue_assurance"], [/subscription/, "subscription_billing"], [/retainer|fixed-fee|hourly/, "project_billing"], [/amazon|flipkart|quick commerce|delivery apps|marketplace/, "marketplace_recon"],
      [/own website|online orders/, "gateway_recon"], [/distributor|dealer/, "credit_controller"], [/insurance|tpa/, "insurance_claims"], [/course fees|instalment/, "fee_collection"], [/milestone/, "milestone_billing"],
      [/interest income/, "loan_monitor"], [/gpu/, "compute_auditor"], [/cloud/, "cloud_cost"], [/software tools/, "saas_spend"], [/freelancer|contractor/, "contractor_payouts"], [/freight|shipping|cold-chain|courier/, "logistics_auditor"],
      [/inventory|raw material|ingredients|packaging/, "inventory"], [/trade schemes/, "trade_scheme"], [/salar|staff|faculty|labour|drivers/, "payroll_checker"], [/exports|foreign/, "forex"], [/grant/, "grant_tracker"], [/machinery|equipment/, "fixed_assets"], [/cost of funds/, "covenant"],
    ];
    for (const [re, a] of map) if (re.test(text)) out.push(a);
  }
  // never hire a specialist outside the company's category
  return out.filter((a) => { const x = ARCHETYPES.find((y) => y.id === a); return x && (!x.categories || !catId || x.categories.includes(catId)); });
}

/* ------------------------------------------------------------------ team */

/**
 * Proposes a team from three signals, strongest first: case kinds the data will
 * produce (those seats are required), answers in the interview, then the
 * category's usual seats. Specialists outside the category are never suggested
 * unless the data itself needs them. Returns the whole catalog for browsing.
 */
export async function proposeTeam(companyId: string) {
  await loadRecords(companyId);
  const { cat } = await companyCat(companyId);
  const data = await dataSummary(companyId);
  const answers = await answersOf(companyId);
  const qs = interview(cat?.id, await partiesInData(companyId));

  const caseKinds = new Map<string, number>();
  for (const k of ["gpu_invoice_line", "customer_invoice", "purchase_invoice", "scheme_claim", "milk_bill", "freight_invoice"])
    for (const r of records(companyId, k)) {
      const t = triggerFor(companyId, r);
      if (t) caseKinds.set(t.kind, (caseKinds.get(t.kind) ?? 0) + 1);
    }
  const why = new Map<string, string>();
  const strength = new Map<string, number>();
  const add = (id: string, score: number, reason: string) => {
    if ((strength.get(id) ?? -1) < score) { strength.set(id, score); why.set(id, reason); }
  };
  add("steward", 100, data.length ? `${data.length} kinds of records across your sources need one version of the truth` : "Keeps every source you connect mapped and in sync");
  add("controls_lead", 100, "Applies the rulebook and asks you whenever a case is above your limit");
  for (const [kind, n] of caseKinds) for (const role of PIPELINES[kind] ?? []) {
    const lab = (KIND_LABEL[kind] ?? kind).toLowerCase();
    add(role, 90, `Your data already has ${n} ${lab} case${n > 1 ? "s" : ""} for this seat to work`);
  }
  for (const a of answers) {
    const q = qs.find((x) => x.id === a.qid);
    if (!q) continue;
    const labels = [...a.values.map((v) => label(q, v)), ...(a.other ? [a.other] : [])];
    for (const id of hireFromAnswer(a.qid, a.values, labels, cat?.id)) {
      const hit = labels.find((l) => hireFromAnswer(a.qid, q.options.filter((o) => o.label === l).map((o) => o.id), [l], cat?.id).includes(id)) ?? labels[0];
      add(id, 70, `You said: “${hit}”`);
    }
  }
  const pool = ARCHETYPES.filter((x) => !x.categories || !cat || x.categories.includes(cat.id) || strength.has(x.id));
  const sourceNames = (await all<any>("SELECT name FROM sources WHERE company_id = ?", companyId)).map((x) => x.name);
  const catalog = pool.map((x) => ({
    archetype: x.id,
    name: x.name,
    role: x.role,
    group: x.group,
    color: x.color,
    icon: x.icon,
    tools: x.tools,
    duty: x.duty,
    recommended: strength.has(x.id),
    required: (strength.get(x.id) ?? 0) >= 90,
    reason: why.get(x.id) ?? (x.categories ? `Common in ${cat?.label ?? "companies like yours"}` : "Useful for any finance team"),
  }));
  catalog.sort((p, q) => (strength.get(q.archetype) ?? 0) - (strength.get(p.archetype) ?? 0));
  void sourceNames;
  return catalog;
}

/* ------------------------------------------------------------------ policies from history */

export async function minePolicies(companyId: string) {
  await loadRecords(companyId);
  // rules you set in the interview
  const answers = await answersOf(companyId);
  const val = (qid: string) => answers.find((a) => a.qid === qid)?.values[0];
  const addRule = async (key: string, kind: string, title: string, description: string, params: any, note: string) => {
    if (await get("SELECT id FROM policies WHERE company_id = ? AND key = ?", companyId, key)) {
      await run("UPDATE policies SET title = ?, description = ?, params = ?, evidence = ? WHERE company_id = ? AND key = ? AND status = 'PROPOSED'", title, description, JSON.stringify(params), JSON.stringify([{ note }]), companyId, key);
      return;
    }
    const n = (await get<{ n: number }>("SELECT COUNT(*) n FROM policies WHERE company_id = ?", companyId))!.n;
    await run("INSERT INTO policies (id, company_id, key, kind, title, description, params, status, origin, evidence, proposed_by, created_at) VALUES (?,?,?,?,?,?,?,?,?,?,?,?)",
      `POL-${String(n + 1).padStart(3, "0")}`, companyId, key, kind, title, description, JSON.stringify(params), "PROPOSED", "interview", JSON.stringify([{ note }]), `${companyId}:controls_lead`, now());
  };
  const lim = val("limit");
  if (lim !== undefined) {
    const v = Number(lim);
    if (v) await addRule("*:limit", "*", `Act without asking up to ${inr(v)}`, `Agents settle cases up to ${inr(v)} on their own and log it. Above that they ask you.`, { mode: "auto_execute_below", value: v }, `You chose ${inr(v)} in onboarding`);
    else await addRule("*:limit", "*", "Always ask me first", "Agents never act on a case without your approval.", { mode: "always_ask" }, "You chose “Always ask me” in onboarding");
  }
  const mat = Number(val("materiality") ?? 0);
  if (mat) await addRule("*:materiality", "*", `Accept differences under ${inr(mat)}`, `Differences below ${inr(mat)} are accepted and logged instead of disputed.`, { mode: "accept_below", value: mat }, `You chose under ${inr(mat)} in onboarding`);
  const gst = val("gst");
  if (gst) await addRule("itc_risk:gst", "itc_risk", gst, "How the GST desk treats bills missing from GSTR-2B.", { mode: "note", bullets: [gst] }, "Your answer in onboarding");
  const hist = records(companyId, "ledger_history").map((r) => r.data);
  const out: any[] = [];
  const byKind = new Map<string, any[]>();
  hist.forEach((h) => byKind.set(h.kind, [...(byKind.get(h.kind) ?? []), h]));
  for (const [kind, rows] of byKind) {
    const acc = rows.filter((r) => /accept/i.test(r.outcome)).map((r) => Number(r.variance));
    const dis = rows.filter((r) => /disput|reject/i.test(r.outcome)).map((r) => Number(r.variance));
    if (acc.length < 3) continue;
    const maxAcc = Math.max(...acc);
    const minDis = dis.length ? Math.min(...dis) : Infinity;
    if (maxAcc >= minDis) continue;
    const step = maxAcc > 100000 ? 25000 : 5000;
    const value = Math.min(Math.ceil(maxAcc / step) * step, minDis - 1);
    if (await get("SELECT id FROM policies WHERE company_id = ? AND key = ?", companyId, `${kind}:materiality`)) continue;
    const n = (await get<{ n: number }>("SELECT COUNT(*) n FROM policies WHERE company_id = ?", companyId))!.n;
    const id = `POL-${String(n + 1).padStart(3, "0")}`;
    const label = KIND_LABEL[kind] ?? kind;
    await run(
      "INSERT INTO policies (id, company_id, key, kind, title, description, params, status, origin, evidence, proposed_by, created_at) VALUES (?,?,?,?,?,?,?,?,?,?,?,?)",
      id, companyId, `${kind}:materiality`, kind, `${label} cases: accept variances under ${inr(value)}`,
      `In your history, ${acc.length} variances up to ${inr(maxAcc)} were accepted${dis.length ? ` and ${dis.length} from ${inr(minDis)} up were disputed` : ""}. Accept variances below ${inr(value)} without disputing.`,
      JSON.stringify({ mode: "accept_below", value }), "PROPOSED", "onboarding",
      JSON.stringify([{ note: `${acc.length} accepted (max ${inr(maxAcc)}), ${dis.length} disputed${dis.length ? ` (min ${inr(minDis)})` : ""}` }]), `${companyId}:controls_lead`, now(),
    );
    out.push(id);
  }
  // precedents (past judgement calls) become corrections the Controls Lead can learn from
  for (const p of records(companyId, "precedent").map((r) => r.data)) {
    await run("INSERT OR IGNORE INTO corrections (id, company_id, work_item_id, kind, note, data, period, created_at) VALUES (?,?,?,?,?,?,?,?)", `CR-${p.ref}`, companyId, p.ref, p.kind, p.note, JSON.stringify({ type: p.type, value: Number(p.value) }), p.period, now());
  }
  return (await all<any>("SELECT * FROM policies WHERE company_id = ? ORDER BY created_at", companyId)).map((p) => ({ ...p, params: j(p.params, {}), evidence: j(p.evidence, []) }));
}

/* ------------------------------------------------------------------ finish */

export async function finish(companyId: string, archetypes: string[], policyIds: string[], controllerName?: string) {
  await run("DELETE FROM agents WHERE company_id = ?", companyId);
  const order = (id: string) => (id === "steward" ? -1 : id === "controls_lead" ? 98 : id === "liaison" || id === "credit_controller" ? 97 : 0);
  const reasons = new Map((await proposeTeam(companyId)).map((a) => [a.archetype, a.reason]));
  const picked = [...new Set(archetypes)].filter((a) => ARCHETYPES.some((x) => x.id === a)).sort((x, y) => order(x) - order(y));
  for (const [i, a] of picked.entries()) await addAgent(companyId, a, i, { reason: reasons.get(a) });
  // the gateway's own needs: there is always a steward and a controls lead
  for (const must of ["steward", "controls_lead"]) if (!await get("SELECT id FROM agents WHERE company_id = ? AND archetype = ? AND approved = 1", companyId, must)) await addAgent(companyId, must, 99);
  for (const pid of policyIds) await run("UPDATE policies SET status = 'APPROVED', decided_by = 'human:controller' WHERE company_id = ? AND id = ?", companyId, pid);
  if (controllerName) await run("UPDATE companies SET controller = ? WHERE id = ?", controllerName, companyId);
  const c = await get<any>("SELECT * FROM companies WHERE id = ?", companyId);
  const cat = category(c.category);
  const p = j<any>(c.profile, {});
  const data = await dataSummary(companyId);
  await run("UPDATE companies SET onboarded = 1, profile = ? WHERE id = ?", JSON.stringify({ ...p, metricsTitle: "Records under watch", period: new Date().toLocaleDateString("en-IN", { month: "short", year: "numeric" }), metrics: undefined, asks: ["Where are we losing money?", "What needs my approval?", "Which source do you trust least?", cat?.physical ? "Are freight bills in line with trips?" : "Which vendors cost us the most?"], dataFound: data }), companyId);
  for (const s of await all<any>("SELECT id, name FROM sources WHERE company_id = ?", companyId)) await addNode(companyId, { id: `src-${slug(s.name)}`, type: "system", label: s.name, detail: "Connected source" }, "confirmed", "connector", "co", "records in");
  await audit(companyId, "human:controller", "finish_onboarding", companyId, { agents: picked, policies: policyIds });
  const created = await detect(companyId);
  await emit(companyId, { type: "changed" });
  return { created };
}

export async function summarizeText(companyId: string, text: string, name: string) {
  const out = await chat([{ role: "system", content: "Summarise this company document in 2 sentences for a finance onboarding: what it is and any amounts, parties, clauses or thresholds that matter." }, { role: "user", content: text.slice(0, 8000) }], { maxTokens: 160 });
  const label = out ?? text.replace(/\s+/g, " ").slice(0, 140);
  await addNode(companyId, { id: `doc-${slug(name)}`, type: "fact", label: name, detail: label }, "confirmed", "document", "co", "documented in");
  return label;
}
