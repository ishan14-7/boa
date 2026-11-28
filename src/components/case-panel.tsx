"use client";

/* eslint-disable @typescript-eslint/no-explicit-any */
import { useCallback, useEffect, useState } from "react";
import { ArrowLeft, Check, ChevronRight, ExternalLink, FileSpreadsheet, FileText, Hash, Loader2, MessageSquareQuote, Scale, ShieldCheck, X } from "lucide-react";
import { AgentAvatar, Dot, StatusChip, TONE } from "@/components/bits";
import { Ask } from "@/components/sidebar";
import { api, type Detail, type Snapshot } from "@/lib/client";
import { ago, cn, inr } from "@/lib/format";
import { actionWords, actorWords } from "@/lib/words";

export function CasePanel({ snap, id, version, onBack }: { snap: Snapshot; id: string; version: number; onBack: () => void }) {
  const [d, setD] = useState<Detail | null>(null);
  const load = useCallback(() => api<Detail>(`/api/c/${snap.company.id}/work-items/${id}`).then(setD).catch(() => {}), [snap.company.id, id]);
  useEffect(() => {
    load();
  }, [load, version]);

  if (!d) return <div className="grid h-full place-items-center"><Loader2 className="h-5 w-5 animate-spin text-ink-3" /></div>;
  const f = d.state.finding;
  const pending = d.approvals.find((a: any) => a.status === "pending");
  const agentOf = (aid: string | null) => snap.agents.find((a) => a.id === aid);
  const lastAgent = agentOf([...d.steps].reverse().find((s: any) => s.agent_id)?.agent_id ?? null);

  return (
    <div className="flex h-full flex-col">
      <div className="scroll-thin flex-1 overflow-y-auto">
        <div className="sticky top-0 z-10 flex items-center gap-2 border-b border-line bg-panel/95 px-5 py-3 backdrop-blur">
          <button onClick={onBack} className="flex items-center gap-1.5 text-sm text-ink-2 hover:text-ink">
            <ArrowLeft className="h-4 w-4" /> Back
          </button>
          <span className="ml-auto" />
          <StatusChip status={d.status} resolution={d.state.resolution} />
        </div>

        <div className="px-5 pt-4">
          <div className="text-[12px] font-medium text-ink-3">{d.kindLabel}{d.period ? ` · ${d.period}` : ""}</div>
          <h2 className="mt-1 text-xl font-semibold leading-snug">{f?.headline ?? d.title}</h2>
          <div className="mt-0.5 text-sm text-ink-2">{d.title}</div>
        </div>

        {f && f.rows.length > 0 && (
          <div className="mx-5 mt-4 overflow-hidden rounded-xl border border-line">
            {f.rows.map((r: any, i: number) => (
              <div key={i} className="flex items-center gap-3 border-b border-line px-3.5 py-2.5 last:border-0">
                <Dot tone={r.tone ?? "muted"} />
                <div className="min-w-0 flex-1">
                  <div className="text-[13.5px]">{r.label}</div>
                  {r.sub && <div className="truncate text-[11.5px] text-ink-3">{r.sub}</div>}
                </div>
                {r.delta && <span className={cn("rounded-md px-1.5 py-0.5 text-[11px]", r.delta === "same as billed" ? "bg-saffron-soft text-saffron" : "bg-rose-soft text-rose")}>{r.delta}</span>}
                <span className="text-right text-[13.5px] font-medium tabular-nums">{r.value}</span>
              </div>
            ))}
            {f.total && (
              <div className={cn("flex items-center justify-between px-3.5 py-3 font-semibold", TONE[f.total.tone]?.bg, TONE[f.total.tone]?.text)}>
                <span>{f.total.label}</span>
                <span className="tabular-nums">{f.total.value}</span>
              </div>
            )}
          </div>
        )}

        {f?.trusted && (
          <div className="mx-5 mt-3 flex gap-2 rounded-xl bg-paper px-3.5 py-3 text-[13px] leading-relaxed text-ink-2">
            <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-teal" />
            <div><span className="font-medium text-ink">Which source wins: </span>{f.trusted}</div>
          </div>
        )}

        {f?.citations?.length > 0 && (
          <div className="mx-5 mt-3 flex flex-wrap gap-1.5">
            {f.citations.map((c: any) => (
              <span key={c.id} title={c.text} className="inline-flex cursor-help items-center gap-1 rounded-lg border border-line bg-panel px-2 py-1 text-[12px]">
                <FileText className="h-3 w-3 text-ink-3" />
                {c.title}
              </span>
            ))}
          </div>
        )}
        {f?.notes?.map((n: string) => (
          <div key={n} className="mx-5 mt-2 rounded-lg border border-saffron/30 bg-saffron-soft px-3 py-2 text-[12.5px] text-ink-2">{n}</div>
        ))}

        {d.state.decision?.explanation && (
          <div className="mx-5 mt-4 flex gap-2.5">
            {agentOf(`${snap.company.id}:controls_lead`) && <AgentAvatar role="controls_lead" icon="ShieldCheck" color="#344054" size={28} />}
            <div className="rounded-2xl rounded-tl-sm border border-line bg-panel px-3.5 py-2.5 text-[13px] leading-relaxed">
              <div className="mb-0.5 text-[11px] text-ink-3">Controls Lead · why</div>
              {d.state.decision.explanation}
            </div>
          </div>
        )}

        <Trail companyId={snap.company.id} d={d} policies={snap.policies} />

        {pending && <ApprovalBox companyId={snap.company.id} approval={pending} onDone={load} />}

        {d.state.executed?.letter && (
          <div className="mx-5 mt-4 rounded-xl border border-line bg-panel">
            <div className="border-b border-line px-3.5 py-2 text-[12px] text-ink-3">
              To <span className="text-ink">{d.state.executed.letter.to}</span> · {d.state.executed.letter.subject}
            </div>
            <pre className="whitespace-pre-wrap px-3.5 py-3 font-sans text-[12.5px] leading-relaxed text-ink-2">{d.state.executed.letter.body}</pre>
            <div className="border-t border-line px-3.5 py-2 text-[12px] text-ink-3">
              Booked {inr(d.state.executed.amount)}: from <span className="text-ink-2">{d.state.executed.entry.credit}</span> to <span className="text-ink-2">{d.state.executed.entry.debit}</span>
            </div>
          </div>
        )}

        <div className="mx-5 mt-6">
          <div className="mb-3 text-[13px] font-medium">What the team did</div>
          <div className="space-y-3">
            {d.steps.map((s: any) => {
              const a = agentOf(s.agent_id);
              const mine = !a;
              return (
                <div key={s.id} className={cn("fade-up flex gap-2.5", mine && "flex-row-reverse")}>
                  {a ? <AgentAvatar role={a.archetype} icon={a.icon} color={a.color} size={34} /> : <AgentAvatar role="you" icon="User" color="#1a1714" size={34} />}
                  <div className={cn("min-w-0 max-w-[85%]", mine && "text-right")}>
                    <div className="mb-0.5 text-[11px] text-ink-3">
                      {a?.name ?? snap.company.controller} · {ago(s.created_at)}
                    </div>
                    <div className={cn("inline-block rounded-2xl px-3 py-2 text-left text-[13px] leading-snug", mine ? "rounded-tr-sm bg-ink text-white" : s.tone === "bad" ? "rounded-tl-sm bg-rose-soft" : s.tone === "warn" ? "rounded-tl-sm bg-saffron-soft" : "rounded-tl-sm bg-paper")}>
                      <div className="font-medium">{s.title}</div>
                      {s.summary && <div className={cn("mt-0.5 text-[12px]", mine ? "text-white/75" : "text-ink-2")}>{s.summary}</div>}
                      {s.card === "sources" && (
                        <div className="mt-1.5 space-y-1">
                          {s.detail.sources?.map((src: any) => (
                            <div key={src.label} className="flex items-center gap-2 text-[11.5px]">
                              <Dot tone={src.missing ? "bad" : "ok"} />
                              <span className="text-ink-2">{src.label}</span>
                              <span className="truncate text-ink-3">{src.summary}</span>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
            {d.status !== "DONE" && d.status !== "NEEDS_YOU" && agentOf(d.owner) && (
              <div className="flex items-center gap-2.5">
                <AgentAvatar role={agentOf(d.owner)!.archetype} icon={agentOf(d.owner)!.icon} color={agentOf(d.owner)!.color} size={34} status="working" />
                <div className="flex items-center gap-1 rounded-2xl rounded-tl-sm bg-paper px-3 py-2.5">
                  <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-ink-3 [animation-delay:-0.3s]" />
                  <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-ink-3 [animation-delay:-0.15s]" />
                  <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-ink-3" />
                </div>
              </div>
            )}
          </div>
        </div>

        {d.audit.length > 0 && (
          <details className="mx-5 mb-6 mt-6 rounded-xl border border-line bg-panel">
            <summary className="flex cursor-pointer items-center gap-2 px-3.5 py-2.5 text-[13px]">
              <Hash className="h-3.5 w-3.5 text-ink-3" /> Everything logged on this case ({d.audit.length})
            </summary>
            <div className="border-t border-line px-3.5 py-2">
              {d.audit.map((e: any) => (
                <div key={e.seq} className="flex items-center gap-2 py-1 text-[12px]">
                  <span className={e.allowed ? "text-ink-2" : "text-rose"}>{actionWords(e.action, !!e.allowed)}</span>
                  <span className="truncate text-ink-3">{actorWords(e.actor, snap.agents, snap.company.controller)}</span>
                  <span className="ml-auto shrink-0 text-ink-3">{ago(e.created_at)}</span>
                </div>
              ))}
            </div>
          </details>
        )}
        <div className="h-4" />
      </div>
      <Ask companyId={snap.company.id} workItemId={d.id} suggestions={["Where do these numbers come from?", "Why trust that source?"]} agent={lastAgent} placeholder={`Ask ${lastAgent?.name ?? "the agent"} about this`} />
    </div>
  );
}

function ApprovalBox({ companyId, approval, onDone }: { companyId: string; approval: any; onDone: () => void }) {
  const [mode, setMode] = useState<"idle" | "yes_but" | "reject">("idle");
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const submit = async (decision: "approve" | "reject" | "yes_but") => {
    setBusy(true);
    setErr(null);
    try {
      await api(`/api/c/${companyId}/approvals/${approval.id}`, { decision, note });
      onDone();
    } catch (e) {
      setErr((e as Error).message);
    } finally {
      setBusy(false);
    }
  };
  return (
    <div className="mx-5 mt-4 rounded-2xl border-2 border-saffron/60 bg-saffron-soft/60 p-4">
      <div className="text-[12px] font-semibold text-saffron">Needs your OK</div>
      <div className="mt-1 text-[15px] font-semibold">{approval.proposal?.label}</div>
      <div className="mt-0.5 text-[13px] text-ink-2">{approval.proposal?.text}</div>
      {mode !== "idle" && (
        <textarea
          autoFocus
          value={note}
          onChange={(e) => setNote(e.target.value)}
          rows={2}
          placeholder={mode === "yes_but" ? "Yes, but… e.g. give them 5% grace — DMS misses van sales" : "Why not? e.g. too small to dispute"}
          className="mt-3 w-full resize-none rounded-xl border border-line bg-panel px-3 py-2 text-[13px] outline-none focus:border-ink-3"
        />
      )}
      {err && <div className="mt-2 text-[12px] text-rose">{err}</div>}
      <div className="mt-3 flex flex-wrap gap-2">
        {mode === "idle" ? (
          <>
            <button disabled={busy} onClick={() => submit("approve")} className="flex items-center gap-1.5 rounded-xl bg-ink px-3.5 py-2 text-[13px] font-medium text-white hover:bg-ink/90">
              <Check className="h-4 w-4" /> Approve
            </button>
            <button disabled={busy} onClick={() => setMode("yes_but")} className="flex items-center gap-1.5 rounded-xl border border-line bg-panel px-3.5 py-2 text-[13px] hover:border-ink-3">
              <MessageSquareQuote className="h-4 w-4" /> Yes, but…
            </button>
            <button disabled={busy} onClick={() => setMode("reject")} className="flex items-center gap-1.5 rounded-xl border border-line bg-panel px-3.5 py-2 text-[13px] text-rose hover:border-rose/50">
              <X className="h-4 w-4" /> Reject
            </button>
          </>
        ) : (
          <>
            <button disabled={busy || !note.trim()} onClick={() => submit(mode)} className="flex items-center gap-1.5 rounded-xl bg-ink px-3.5 py-2 text-[13px] font-medium text-white disabled:opacity-40">
              {busy && <Loader2 className="h-3.5 w-3.5 animate-spin" />} {mode === "yes_but" ? "Send to agent" : "Reject"}
            </button>
            <button onClick={() => setMode("idle")} className="rounded-xl px-3 py-2 text-[13px] text-ink-2">Cancel</button>
          </>
        )}
      </div>
      <div className="mt-2.5 text-[11px] text-ink-3">Agents can’t approve their own requests — the gateway enforces it. Your note becomes a precedent.</div>
    </div>
  );
}

/* ------------------------------------------------------------------ evidence trail */

/**
 * How the team got from your files to this conclusion, one hop at a time:
 * the outcome, the rule that decided it, the clauses it relied on, and each
 * record — down to the file and row it was read from.
 */
function Trail({ companyId, d, policies }: { companyId: string; d: Detail; policies: Snapshot["policies"] }) {
  const f = d.state.finding;
  const sources: any[] = d.state.sources ?? d.steps.find((s: any) => s.card === "sources")?.detail?.sources ?? [];
  if (!f && !sources.length) return null;
  const pol = d.state.decision?.policyId ? policies.find((p) => p.id === d.state.decision.policyId) : null;
  const decided = d.state.resolution
    ? { clean: "Closed: every source agrees", accepted: "Accepted under a rule", executed: "Acted on", rejected: "You said no" }[d.state.resolution as string] ?? d.state.resolution
    : d.status === "NEEDS_YOU" ? "Waiting for your OK" : "Being checked";
  return (
    <div className="mx-5 mt-5">
      <div className="mb-2 flex items-center gap-2 text-[13px] font-medium">Evidence trail <span className="text-[11.5px] font-normal text-ink-3">from conclusion back to your files</span></div>
      <ol className="relative space-y-2 border-l-2 border-line pl-4">
        <Hop icon={<Check className="h-3 w-3" />} tone="ink" title={decided} sub={f?.total ? `${f.total.label}: ${f.total.value}` : f?.headline} />
        {(pol || d.state.decision?.why) && <Hop icon={<Scale className="h-3 w-3" />} tone="saffron" title={pol ? `${pol.id} · ${pol.title}` : "No rule covers this"} sub={d.state.decision?.why} />}
        {f?.citations?.map((c: any) => <Hop key={c.id} icon={<FileText className="h-3 w-3" />} tone="indigo" title={`${c.id} · ${c.title}`} sub={`“${c.text}”${c.doc ? ` (in ${c.doc})` : ""}`} />)}
        {sources.map((s, i) => <SourceHop key={i} companyId={companyId} s={s} />)}
      </ol>
    </div>
  );
}

const HOP_TONE: Record<string, string> = { ink: "bg-ink text-white", saffron: "bg-saffron text-white", indigo: "bg-indigo text-white", teal: "bg-teal text-white", rose: "bg-rose text-white" };
function Hop({ icon, tone, title, sub, children }: { icon: React.ReactNode; tone: string; title: string; sub?: string; children?: React.ReactNode }) {
  return (
    <li className="relative">
      <span className={cn("absolute -left-[25px] top-0.5 grid h-4 w-4 place-items-center rounded-full", HOP_TONE[tone])}>{icon}</span>
      <div className="text-[12.5px] font-medium leading-snug">{title}</div>
      {sub && <div className="text-[12px] leading-snug text-ink-2">{sub}</div>}
      {children}
    </li>
  );
}

function SourceHop({ companyId, s }: { companyId: string; s: any }) {
  const [open, setOpen] = useState(false);
  const [t, setT] = useState<any>(null);
  const toggle = async () => {
    setOpen((o) => !o);
    if (!t && !s.missing) setT(await api<any>(`/api/c/${companyId}/trail?kind=${encodeURIComponent(s.kind)}&ext=${encodeURIComponent(s.ext ?? "")}`).catch(() => ({ found: false })));
  };
  return (
    <Hop icon={<FileSpreadsheet className="h-3 w-3" />} tone={s.missing ? "rose" : "teal"} title={`${s.label}${s.missing ? " — not found" : ""}`} sub={s.summary}>
      {!s.missing && (
        <button onClick={toggle} className="mt-0.5 flex items-center gap-1 text-[11.5px] text-ink-3 hover:text-ink">
          <ChevronRight className={cn("h-3 w-3 transition", open && "rotate-90")} /> {s.from} · {s.ext}
        </button>
      )}
      {open && (
        <div className="fade-up mt-1.5 rounded-xl border border-line bg-paper/60 p-2.5">
          {!t ? (
            <Loader2 className="h-3.5 w-3.5 animate-spin text-ink-3" />
          ) : !t.found ? (
            <div className="text-[11.5px] text-ink-3">This came from several records ({s.ext}); open the source to see them.</div>
          ) : (
            <>
              <div className="flex flex-wrap items-center gap-1.5 text-[11.5px]">
                <span className="rounded bg-panel px-1.5 py-0.5 font-medium">{t.source?.name ?? s.from}</span>
                {t.file && <span className="text-ink-3">›</span>}
                {t.file && <span className="rounded bg-panel px-1.5 py-0.5 font-mono">{t.file.file}{t.file.row ? ` · row ${t.file.row}` : ""}</span>}
                {t.file?.url && <a href={t.file.url} target="_blank" className="flex items-center gap-0.5 text-teal hover:underline">open file <ExternalLink className="h-3 w-3" /></a>}
              </div>
              {t.file?.line && <pre className="mt-1.5 overflow-x-auto whitespace-pre rounded bg-panel px-2 py-1 font-mono text-[10.5px] text-ink-2">{t.file.header ? `${t.file.header}\n` : ""}{t.file.line}</pre>}
              <table className="mt-1.5 w-full text-[11.5px]">
                <tbody>
                  {Object.entries(t.fields).filter(([, v]) => typeof v !== "object").slice(0, 12).map(([k, v]) => (
                    <tr key={k} className="border-t border-line/70">
                      <td className="py-0.5 pr-2 font-mono text-[10.5px] text-ink-3">{k}</td>
                      <td className="py-0.5 text-ink-2">{String(v)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
              {t.source?.detail && <div className="mt-1 text-[11px] text-ink-3">{t.source.detail}</div>}
            </>
          )}
        </div>
      )}
    </Hop>
  );
}
