"use client";

/* eslint-disable @typescript-eslint/no-explicit-any */
import { useCallback, useEffect, useMemo, useState } from "react";
import { ArrowLeft, Check, Hash, Loader2, Plus, ShieldAlert, ShieldCheck, X } from "lucide-react";
import { KGGraph, withAgents, type KGEdge, type KGNode } from "@/components/graph/kg-graph";
import { CASE_KINDS, RULE_LIBRARY, RULE_MODES } from "@/lib/catalog";
import { AgentAvatar, Dot } from "@/components/bits";
import { api, type Snapshot } from "@/lib/client";
import { ago, cn, inr, inrShort } from "@/lib/format";
import { actionWords, actorWords, ruleWords } from "@/lib/words";

/* ================================================================== board */

const KIND_TONE: Record<string, string> = {
  gpu_invoice: "#0e9384", api_billing: "#7a5af8", itc_risk: "#c11574", scheme_claim: "#dd2590", milk_bill: "#0086c9", freight: "#4e5ba6", three_way: "#175cd3", duplicate_invoice: "#e31b54",
};
const COLS = [
  { key: "QUEUED", title: "To do", hint: "New records the team will check", bar: "#98a2b3" },
  { key: "WORKING", title: "In progress", hint: "An agent is on it", bar: "var(--teal)" },
  { key: "NEEDS_YOU", title: "Needs you", hint: "Waiting for your OK", bar: "var(--saffron)" },
  { key: "DONE", title: "Done", hint: "Closed, with the outcome", bar: "var(--leaf)" },
];

/** Trello-style board: one list per stage, one card per case. */
export function Board({ snap, onOpen }: { snap: Snapshot; onOpen: (id: string) => void }) {
  const [kind, setKind] = useState<string>("all");
  const [agent, setAgent] = useState<string>("all");
  const [q, setQ] = useState("");
  const kinds = [...new Set(snap.workItems.map((w) => w.kind))];
  const items = snap.workItems.filter((w) => (kind === "all" || w.kind === kind) && (agent === "all" || w.owner === agent) && (!q || `${w.title} ${w.headline ?? ""}`.toLowerCase().includes(q.toLowerCase())));
  return (
    <div className="flex h-full flex-col" style={{ background: "linear-gradient(180deg, #f3f0e8, var(--paper))" }}>
      <div className="flex shrink-0 flex-wrap items-center gap-2 px-4 pb-1 pt-4 md:px-6">
        <h2 className="mr-2 text-xl" style={{ fontFamily: "var(--font-display)" }}>Board</h2>
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search cards" className="w-44 rounded-lg border border-line bg-panel px-2.5 py-1.5 text-[12.5px] outline-none focus:border-ink-3" />
        <select value={kind} onChange={(e) => setKind(e.target.value)} className="rounded-lg border border-line bg-panel px-2 py-1.5 text-[12.5px]">
          <option value="all">All case types</option>
          {kinds.map((k) => <option key={k} value={k}>{snap.workItems.find((w) => w.kind === k)?.kindLabel}</option>)}
        </select>
        <select value={agent} onChange={(e) => setAgent(e.target.value)} className="rounded-lg border border-line bg-panel px-2 py-1.5 text-[12.5px]">
          <option value="all">Everyone</option>
          {snap.agents.map((a) => <option key={a.id} value={a.id}>{a.name}</option>)}
        </select>
        <span className="ml-auto text-[12px] text-ink-3">{items.length} cards</span>
      </div>
      <div className="flex min-h-0 flex-1 snap-x snap-mandatory gap-3 overflow-x-auto p-4 md:px-6">
        {COLS.map((c) => {
          const list = items.filter((w) => w.status === c.key);
          const total = list.reduce((x, w) => x + (w.impact || 0), 0);
          return (
            <div key={c.key} className="flex max-h-full w-[82vw] shrink-0 snap-start flex-col rounded-2xl bg-[#ebe8e0] md:w-[290px]">
              <div className="px-3 pb-2 pt-3">
                <div className="flex items-center gap-2">
                  <span className="h-2.5 w-2.5 rounded-full" style={{ background: c.bar }} />
                  <span className="text-[13.5px] font-semibold">{c.title}</span>
                  <span className="rounded-full bg-panel/70 px-1.5 text-[11px] text-ink-2">{list.length}</span>
                  {total > 0 && <span className="ml-auto text-[11px] tabular-nums text-ink-3">{inrShort(total)}</span>}
                </div>
                <div className="mt-0.5 pl-[18px] text-[11px] text-ink-3">{c.hint}</div>
              </div>
              <div className="scroll-thin flex-1 space-y-2 overflow-y-auto px-2 pb-2">
                {list.map((w) => {
                  const a = snap.agents.find((x) => x.id === w.owner);
                  const tone = KIND_TONE[w.kind] ?? "#667085";
                  return (
                    <button key={w.id} onClick={() => onOpen(w.id)} className="fade-up block w-full rounded-xl bg-panel p-2.5 text-left shadow-[0_1px_0_rgba(27,26,23,0.12)] transition hover:shadow-md">
                      <span className="mb-1.5 inline-block rounded px-1.5 py-0.5 text-[10.5px] font-medium text-white" style={{ background: tone }}>{w.kindLabel}</span>
                      <div className="text-[13px] font-medium leading-snug">{w.headline ?? w.title}</div>
                      {w.headline && <div className="mt-0.5 truncate text-[11.5px] text-ink-3">{w.title}</div>}
                      <div className="mt-2 flex items-center gap-2 text-[11px] text-ink-3">
                        {w.impact > 0 && <span className={cn("rounded px-1.5 py-0.5 tabular-nums", w.status === "DONE" && w.resolution === "executed" ? "bg-leaf-soft text-leaf" : "bg-paper text-ink-2")}>{inrShort(w.impact)}</span>}
                        {w.status === "DONE" && <span className="truncate">{w.resolution === "executed" ? "recovered" : w.resolution === "clean" ? "matched" : w.resolution === "accepted" ? "accepted by rule" : w.resolution}</span>}
                        <span className="ml-auto">{ago(w.updated_at)}</span>
                        {a && <AgentAvatar role={a.archetype} icon={a.icon} color={a.color} size={20} />}
                      </div>
                    </button>
                  );
                })}
                {!list.length && <div className="rounded-xl border border-dashed border-line-2 px-3 py-4 text-center text-[12px] text-ink-3">Nothing here</div>}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

/* ================================================================== audit */

export function Audit({ snap, version }: { snap: Snapshot; version: number }) {
  const [data, setData] = useState<{ entries: any[]; chain: any } | null>(null);
  const [tests, setTests] = useState<any[] | null>(null);
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    api<any>(`/api/c/${snap.company.id}/audit`).then(setData).catch(() => {});
  }, [snap.company.id, version]);
  const runTests = async () => {
    setBusy(true);
    const r = await api<{ results: any[] }>(`/api/c/${snap.company.id}/guardrail`, {});
    setTests(r.results);
    setBusy(false);
    api<any>(`/api/c/${snap.company.id}/audit`).then(setData);
  };
  return (
    <div className="scroll-thin h-full overflow-y-auto p-6">
      <div className="flex flex-wrap items-center gap-3">
        <h2 className="text-2xl" style={{ fontFamily: "var(--font-display)" }}>Audit trail</h2>
        {data && (
          <span className={cn("flex items-center gap-1.5 rounded-full px-3 py-1 text-[12px] font-medium", data.chain.ok ? "bg-leaf-soft text-leaf" : "bg-rose-soft text-rose")}>
            {data.chain.ok ? <ShieldCheck className="h-3.5 w-3.5" /> : <ShieldAlert className="h-3.5 w-3.5" />}
            {data.chain.ok ? `Tamper-proof · ${data.chain.count} entries verified` : `Tampering detected at entry ${data.chain.brokenAt}`}
          </span>
        )}
        <span className="text-[12px] text-ink-3">Nothing here can be edited or deleted, and each entry is sealed to the one before it.</span>
        <button onClick={runTests} disabled={busy} className="ml-auto flex items-center gap-1.5 rounded-xl border border-line bg-panel px-3 py-2 text-[13px] hover:border-ink-3">
          {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <ShieldAlert className="h-4 w-4 text-rose" />} Test the guardrails
        </button>
      </div>
      {tests && (
        <div className="mt-4 grid gap-2 md:grid-cols-3">
          {tests.map((t) => (
            <div key={t.attempt} className="fade-up rounded-xl border border-rose/30 bg-rose-soft/50 p-3 text-[13px]">
              <div className="font-medium">{t.attempt}</div>
              <div className="mt-1 text-[12px] text-rose">{t.outcome}</div>
            </div>
          ))}
        </div>
      )}
      <div className="mt-5 overflow-hidden rounded-2xl border border-line bg-panel">
        <table className="w-full text-[12.5px]">
          <thead className="bg-paper text-left text-[11px] uppercase tracking-wide text-ink-3">
            <tr>
              <th className="px-3 py-2">When</th><th className="px-3 py-2">Who</th><th className="px-3 py-2">What happened</th><th className="px-3 py-2">Result</th>
            </tr>
          </thead>
          <tbody>
            {data?.entries.map((e) => {
              const a = snap.agents.find((x) => x.id === e.actor);
              return (
                <tr key={e.seq} className={cn("border-t border-line", !e.allowed && "bg-rose-soft/40")}>
                  <td className="whitespace-nowrap px-3 py-2 text-ink-3">{ago(e.created_at)}</td>
                  <td className="px-3 py-2">{a?.name ?? actorWords(e.actor, snap.agents, snap.company.controller)}</td>
                  <td className="px-3 py-2">{actionWords(e.action)}</td>
                  <td className="px-3 py-2">{e.allowed ? <span className="text-leaf">Done</span> : <span className="text-rose">Blocked: {e.reason}</span>}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}

const TOOL_WORDS: Record<string, string> = {
  read_records: "read your records", record_finding: "write up findings", request_approval: "ask you", post_ledger: "book entries",
  send_message: "send letters", hold_payment: "hold payments", propose_policy: "suggest rules", propose_action: "propose fixes", map_source: "map new data",
};

/* ================================================================== rules */

const MODE_WORDS: Record<string, string> = { accept_below: "Accept under", auto_execute_below: "Act alone up to", grace_pct: "Grace", always_ask: "Always ask", note: "Guidance" };

/** The rulebook: rules in force, a library to add from, and a builder for your own. */
export function Rules({ snap, focus, onChanged }: { snap: Snapshot; focus?: string | null; onChanged: () => void }) {
  const [busy, setBusy] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [view, setView] = useState<"book" | "library" | "new">("book");
  const decide = async (id: string, approve: boolean) => {
    setBusy(id);
    await api(`/api/c/${snap.company.id}/policies/${id}`, { approve });
    setBusy(null);
    onChanged();
  };
  const create = async (body: any, key: string) => {
    setBusy(key);
    setErr(null);
    try {
      await api(`/api/c/${snap.company.id}/policies`, body);
      onChanged();
      setView("book");
    } catch (e) {
      setErr((e as Error).message);
    } finally {
      setBusy(null);
    }
  };
  const inForce = snap.policies.filter((p) => p.status === "APPROVED");
  const waiting = snap.policies.filter((p) => p.status === "PROPOSED");
  const off = snap.policies.filter((p) => p.status === "REJECTED");
  const have = new Set(snap.policies.filter((p) => p.status === "APPROVED").map((p) => p.key));
  const cat = snap.company.category;
  const library = RULE_LIBRARY.filter((r) => !r.categories || !cat || r.categories.includes(cat) || (snap.company.simulated && true));

  return (
    <div className="scroll-thin h-full overflow-y-auto p-4 md:p-6">
      <div className="flex flex-wrap items-center gap-3">
        <h2 className="text-2xl" style={{ fontFamily: "var(--font-display)" }}>Rulebook</h2>
        <div className="flex rounded-xl bg-panel p-0.5 text-[13px] shadow-sm">
          {([["book", `In force · ${inForce.length}`], ["library", "Add from library"], ["new", "Write a rule"]] as const).map(([k, l]) => (
            <button key={k} onClick={() => setView(k)} className={cn("rounded-lg px-3 py-1.5", view === k ? "bg-ink text-white" : "text-ink-2 hover:text-ink")}>{l}</button>
          ))}
        </div>
      </div>
      <p className="mt-1 max-w-2xl text-sm text-ink-2">Agents follow only rules in force. Every decision cites the rule it used, so you can trace why something was accepted, settled or brought to you.</p>
      {err && <div className="mt-3 text-[13px] text-rose">{err}</div>}

      {view === "book" && (
        <>
          {waiting.length > 0 && <div className="mt-5 text-[13px] font-medium text-saffron">Waiting for you · {waiting.length}</div>}
          <div className="mt-2 grid gap-3 lg:grid-cols-2">
            {[...waiting, ...inForce, ...off].map((p) => (
              <div key={p.id} className={cn("rounded-2xl border bg-panel p-4", p.status === "PROPOSED" ? "border-saffron/60 shadow-[0_0_0_3px_var(--saffron-soft)]" : "border-line", p.status === "REJECTED" && "opacity-60", focus === p.id && "ring-2 ring-saffron")}>
                <div className="flex flex-wrap items-center gap-2">
                  <span className={cn("rounded-full px-2 py-0.5 text-[11px] font-medium", p.status === "APPROVED" ? "bg-leaf-soft text-leaf" : p.status === "PROPOSED" ? "bg-saffron-soft text-saffron" : "bg-paper text-ink-3")}>{p.status === "APPROVED" ? "in force" : p.status === "PROPOSED" ? "waiting for you" : "off"}</span>
                  <span className="rounded-full bg-paper px-2 py-0.5 text-[11px] text-ink-2">{CASE_KINDS.find((k) => k.id === p.kind)?.label ?? p.kind}</span>
                  <span className="rounded-full bg-paper px-2 py-0.5 text-[11px] text-ink-2">{MODE_WORDS[p.params.mode] ?? p.params.mode}{p.params.value ? ` ${p.params.mode === "grace_pct" ? `${p.params.value}%` : inr(p.params.value)}` : ""}</span>
                  <span className="ml-auto text-[11px] text-ink-3">{p.id} · {p.origin === "learned" ? "learned from your notes" : p.origin === "interview" ? "from onboarding" : p.origin === "library" ? "from the library" : p.origin === "you" ? "written by you" : "found in your past books"}</span>
                </div>
                <div className="mt-2 text-[15px] font-semibold">{p.title}</div>
                {ruleWords(p.params, inr) && <div className="mt-0.5 text-[13px] text-ink-2">{ruleWords(p.params, inr)}</div>}
                {(p.params.bullets?.length ? p.params.bullets : p.evidence.map((e: any) => e.note)).length > 0 && (
                  <ul className="mt-2 space-y-1">
                    {(p.params.bullets?.length ? p.params.bullets : p.evidence.map((e: any) => (e.period ? `${e.period}: ${e.note}` : e.note))).map((b: string, i: number) => (
                      <li key={i} className="flex gap-2 text-[12.5px] text-ink-2"><span className="mt-[7px] h-1 w-1 shrink-0 rounded-full bg-ink-3" />{b}</li>
                    ))}
                  </ul>
                )}
                <div className="mt-3 flex gap-2">
                  {p.status === "PROPOSED" && (
                    <>
                      <button disabled={!!busy} onClick={() => decide(p.id, true)} className="flex items-center gap-1.5 rounded-xl bg-ink px-3 py-1.5 text-[13px] text-white">{busy === p.id ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Check className="h-4 w-4" />} Approve rule</button>
                      <button disabled={!!busy} onClick={() => decide(p.id, false)} className="flex items-center gap-1.5 rounded-xl border border-line px-3 py-1.5 text-[13px] text-rose"><X className="h-4 w-4" /> Reject</button>
                    </>
                  )}
                  {p.status === "APPROVED" && <button disabled={!!busy} onClick={() => decide(p.id, false)} className="rounded-xl border border-line px-3 py-1.5 text-[12.5px] text-ink-2 hover:border-ink-3">Turn off</button>}
                  {p.status === "REJECTED" && <button disabled={!!busy} onClick={() => decide(p.id, true)} className="rounded-xl border border-line px-3 py-1.5 text-[12.5px] text-ink-2 hover:border-ink-3">Turn on</button>}
                </div>
              </div>
            ))}
          </div>
          {!snap.policies.length && <div className="mt-6 rounded-2xl border border-dashed border-line-2 p-6 text-center text-[13px] text-ink-3">No rules yet. Add one from the library or write your own.</div>}
        </>
      )}

      {view === "library" && (
        <div className="mt-5 grid gap-3 md:grid-cols-2 xl:grid-cols-3">
          {library.map((r) => {
            const added = have.has(`lib:${r.id}`);
            return (
              <div key={r.id} className="flex flex-col rounded-2xl border border-line bg-panel p-4">
                <div className="flex flex-wrap gap-1.5">
                  <span className="rounded-full bg-paper px-2 py-0.5 text-[11px] text-ink-2">{CASE_KINDS.find((k) => k.id === r.kind)?.label}</span>
                  <span className="rounded-full bg-paper px-2 py-0.5 text-[11px] text-ink-2">{MODE_WORDS[r.mode]}{r.value ? ` ${r.mode === "grace_pct" ? `${r.value}%` : inr(r.value)}` : ""}</span>
                </div>
                <div className="mt-2 text-[14.5px] font-semibold">{r.title}</div>
                <ul className="mt-1.5 flex-1 space-y-1">
                  {r.bullets.map((b) => <li key={b} className="flex gap-2 text-[12.5px] text-ink-2"><span className="mt-[7px] h-1 w-1 shrink-0 rounded-full bg-ink-3" />{b}</li>)}
                </ul>
                <button disabled={added || !!busy} onClick={() => create({ template: r.id, title: r.title, kind: r.kind, mode: r.mode, value: r.value, bullets: r.bullets }, r.id)} className={cn("mt-3 flex w-fit items-center gap-1.5 rounded-xl px-3 py-1.5 text-[13px]", added ? "bg-leaf-soft text-leaf" : "bg-ink text-white")}>
                  {busy === r.id ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : added ? <Check className="h-4 w-4" /> : <Plus className="h-4 w-4" />} {added ? "In your rulebook" : "Add rule"}
                </button>
              </div>
            );
          })}
        </div>
      )}

      {view === "new" && <RuleBuilder busy={busy === "new"} onSave={(b) => create(b, "new")} />}
    </div>
  );
}

function RuleBuilder({ onSave, busy }: { onSave: (b: any) => void; busy: boolean }) {
  const [title, setTitle] = useState("");
  const [kind, setKind] = useState("*");
  const [mode, setMode] = useState<string>("accept_below");
  const [value, setValue] = useState<number>(5000);
  const [bullets, setBullets] = useState<string[]>([""]);
  const needs = RULE_MODES.find((m) => m.id === mode)?.needs;
  const preview = `${CASE_KINDS.find((k) => k.id === kind)?.label}: ${RULE_MODES.find((m) => m.id === mode)?.label.toLowerCase()}${needs === "amount" ? ` ${inr(value)}` : needs === "pct" ? ` ${value}%` : ""}`;
  return (
    <div className="mt-5 max-w-2xl rounded-2xl border border-line bg-panel p-5">
      <label className="block text-[12.5px] text-ink-2">Rule name
        <input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="e.g. Don’t dispute small courier differences" className="mt-1 w-full rounded-xl border border-line px-3 py-2 text-[14px] outline-none focus:border-ink-3" />
      </label>
      <div className="mt-4 grid gap-3 sm:grid-cols-3">
        <label className="block text-[12.5px] text-ink-2">Applies to
          <select value={kind} onChange={(e) => setKind(e.target.value)} className="mt-1 w-full rounded-xl border border-line bg-panel px-2.5 py-2 text-[13px]">
            {CASE_KINDS.map((k) => <option key={k.id} value={k.id}>{k.label}</option>)}
          </select>
        </label>
        <label className="block text-[12.5px] text-ink-2">What to do
          <select value={mode} onChange={(e) => { setMode(e.target.value); if (e.target.value === "grace_pct") setValue(5); else if (value < 100) setValue(5000); }} className="mt-1 w-full rounded-xl border border-line bg-panel px-2.5 py-2 text-[13px]">
            {RULE_MODES.map((m) => <option key={m.id} value={m.id}>{m.label}</option>)}
          </select>
        </label>
        {needs && (
          <label className="block text-[12.5px] text-ink-2">{needs === "pct" ? "Grace %" : "Amount (₹)"}
            {needs === "pct" ? (
              <select value={value} onChange={(e) => setValue(Number(e.target.value))} className="mt-1 w-full rounded-xl border border-line bg-panel px-2.5 py-2 text-[13px]">
                {[2, 3, 5, 7.5, 10].map((v) => <option key={v} value={v}>{v}%</option>)}
              </select>
            ) : (
              <select value={value} onChange={(e) => setValue(Number(e.target.value))} className="mt-1 w-full rounded-xl border border-line bg-panel px-2.5 py-2 text-[13px]">
                {[1000, 2000, 5000, 10000, 25000, 50000, 100000, 500000].map((v) => <option key={v} value={v}>{inr(v)}</option>)}
              </select>
            )}
          </label>
        )}
      </div>
      <div className="mt-4 text-[12.5px] text-ink-2">Details the agents should follow</div>
      <div className="mt-1 space-y-1.5">
        {bullets.map((b, i) => (
          <div key={i} className="flex items-center gap-2">
            <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-ink-3" />
            <input value={b} onChange={(e) => setBullets((xs) => xs.map((x, k) => (k === i ? e.target.value : x)))} onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); setBullets((xs) => [...xs.slice(0, i + 1), "", ...xs.slice(i + 1)]); } }} placeholder={i === 0 ? "e.g. Still flag the vendor if it happens 3 months in a row" : "Another point"} className="flex-1 rounded-lg border border-line px-2.5 py-1.5 text-[13px] outline-none focus:border-ink-3" />
            {bullets.length > 1 && <button onClick={() => setBullets((xs) => xs.filter((_, k) => k !== i))} aria-label="Remove"><X className="h-3.5 w-3.5 text-ink-3" /></button>}
          </div>
        ))}
        <button onClick={() => setBullets((xs) => [...xs, ""])} className="flex items-center gap-1 pl-3.5 text-[12.5px] text-ink-2 hover:text-ink"><Plus className="h-3.5 w-3.5" /> Add a point</button>
      </div>
      <div className="mt-4 rounded-xl bg-paper px-3 py-2 text-[12.5px] text-ink-2"><span className="font-medium text-ink">Preview: </span>{preview}</div>
      <button disabled={busy || !title.trim()} onClick={() => onSave({ title, kind, mode, value: needs ? value : undefined, bullets })} className="mt-4 flex items-center gap-1.5 rounded-xl bg-ink px-4 py-2 text-[13px] text-white disabled:opacity-40">
        {busy ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Check className="h-4 w-4" />} Put rule in force
      </button>
    </div>
  );
}

/* ================================================================== agent panel */

export function AgentPanel({ snap, id, onBack, onOpen }: { snap: Snapshot; id: string; onBack: () => void; onOpen: (wi: string) => void }) {
  const a = snap.agents.find((x) => x.id === id);
  if (!a) return null;
  const mine = snap.workItems.filter((w) => w.owner === id);
  return (
    <div className="scroll-thin h-full overflow-y-auto">
      <div className="flex items-center border-b border-line px-5 py-3">
        <button onClick={onBack} className="flex items-center gap-1.5 text-sm text-ink-2 hover:text-ink"><ArrowLeft className="h-4 w-4" /> Back</button>
      </div>
      <div className="flex items-center gap-3 px-5 pt-5">
        <AgentAvatar role={a.archetype} icon={a.icon} color={a.color} size={52} status={a.status} />
        <div>
          <div className="text-lg font-semibold">{a.name}</div>
          <div className="text-sm text-ink-2">{a.role}</div>
        </div>
      </div>
      {a.reason && <div className="mx-5 mt-4 rounded-xl bg-paper px-3.5 py-2.5 text-[13px] text-ink-2"><span className="font-medium text-ink">Why it’s on the team: </span>{a.reason}</div>}
      <div className="mx-5 mt-4">
        <div className="mb-1.5 text-[12px] font-medium text-ink-3">What it’s allowed to do</div>
        <div className="flex flex-wrap gap-1.5">
          {a.tools.map((t) => <span key={t} className="rounded-full border border-line bg-panel px-2.5 py-0.5 text-[12px]">{TOOL_WORDS[t] ?? t.replace(/_/g, " ")}</span>)}
          <span className="rounded-full border border-rose/30 bg-rose-soft px-2.5 py-0.5 text-[12px] text-rose line-through">approve its own work</span>
        </div>
      </div>
      <div className="mx-5 mt-5">
        <div className="mb-1.5 text-[12px] font-medium text-ink-3">Recent work</div>
        {a.cards.map((c) => (
          <button key={c.id} onClick={() => onOpen(c.work_item_id)} className="flex w-full items-start gap-2 rounded-lg px-2 py-2 text-left hover:bg-paper">
            <Dot tone={c.card === "approval" ? "warn" : c.tone} className="mt-1.5" />
            <div className="min-w-0">
              <div className="text-[13px]">{c.title}</div>
              <div className="truncate text-[11.5px] text-ink-3">{c.work_item_id} · {c.wi_title}</div>
            </div>
          </button>
        ))}
        {mine.length > 0 && <div className="mt-3 text-[12px] text-ink-3">Holding {mine.length} case(s) right now.</div>}
      </div>
    </div>
  );
}

/* ================================================================== knowledge graph */

export function KnowledgeGraph({ snap, version }: { snap: Snapshot; version: number }) {
  const [g, setG] = useState<{ nodes: KGNode[]; edges: KGEdge[] } | null>(null);
  const [showAgents, setShowAgents] = useState(true);
  const load = useCallback(() => api<any>(`/api/c/${snap.company.id}/graph`).then(setG), [snap.company.id]);
  useEffect(() => {
    load();
  }, [load, version]);
  const data = useMemo(() => (g ? (showAgents ? withAgents(g.nodes, g.edges, snap.agents) : g) : null), [g, snap.agents, showAgents]);
  if (!data) return <div className="grid h-full place-items-center"><Loader2 className="h-5 w-5 animate-spin text-ink-3" /></div>;
  return (
    <div className="relative h-full">
      <KGGraph nodes={data.nodes} edges={data.edges} subtitle={`${g!.nodes.length} entities · ${g!.edges.length} links${showAgents ? ` · ${snap.agents.length} agents on what they own` : ""}`} />
      <label className="absolute bottom-3 left-3 flex items-center gap-1.5 rounded-full border border-line bg-panel px-3 py-1.5 text-[12px] text-ink-2 shadow-sm md:bottom-4 md:left-5">
        <input type="checkbox" checked={showAgents} onChange={(e) => setShowAgents(e.target.checked)} /> Show agents
      </label>
    </div>
  );
}

export { Hash, inr };
