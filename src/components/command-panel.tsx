"use client";

/* eslint-disable @typescript-eslint/no-explicit-any */
import { useEffect, useRef, useState } from "react";
import { ArrowUp, CheckCircle2, CircleDashed, Loader2, MessageSquare, Play, Sparkles, Zap } from "lucide-react";
import { AgentAvatar } from "@/components/bits";
import { api, greeting, type Snapshot, type WorkItemView } from "@/lib/client";
import { cn, inrShort } from "@/lib/format";

type Msg = { role: string; author?: string; content: string; meta?: { agentId?: string } };

/** What happened to a closed case, in a few words. */
function outcome(w: WorkItemView) {
  switch (w.resolution) {
    case "clean": return "Everything matched";
    case "accepted": return "Small difference accepted by rule";
    case "executed": return `Recovered ${inrShort(w.impact)}`;
    case "rejected": return "You said no";
    default: return w.resolution ?? "Closed";
  }
}

/**
 * The right pane: give the team a command, see results. "Ask" routes your
 * question to the teammate whose job it is; "Simulate" drops new records in as
 * if a source synced, and the agents pick them up on the left.
 */
export function CommandPanel({ snap, onOpen, onRule }: { snap: Snapshot; onOpen: (id: string) => void; onRule: (id: string) => void }) {
  const [tab, setTab] = useState<"results" | "chat">("results");
  const [mode, setMode] = useState<"ask" | "simulate">("ask");
  const [q, setQ] = useState("");
  const [msgs, setMsgs] = useState<Msg[]>([]);
  const [busy, setBusy] = useState<string | null>(null);
  const [note, setNote] = useState<string | null>(null);
  const end = useRef<HTMLDivElement>(null);
  const id = snap.company.id;

  useEffect(() => {
    api<{ messages: Msg[] }>(`/api/c/${id}/ask`).then((r) => setMsgs(r.messages.filter((m) => m.role !== "outbound"))).catch(() => {});
  }, [id]);
  useEffect(() => { void end.current?.scrollIntoView({ behavior: "smooth" }); }, [msgs, tab]);

  const ask = async (text: string) => {
    if (!text.trim() || busy) return;
    setTab("chat");
    setBusy("ask");
    setQ("");
    setMsgs((m) => [...m, { role: "user", content: text }]);
    try {
      const r = await api<{ author: string; agentId: string | null; answer: string }>(`/api/c/${id}/ask`, { question: text });
      setMsgs((m) => [...m, { role: "agent", author: r.author, content: r.answer, meta: { agentId: r.agentId ?? undefined } }]);
    } catch (e) {
      setMsgs((m) => [...m, { role: "agent", author: "boa", content: (e as Error).message }]);
    } finally {
      setBusy(null);
    }
  };
  const simulate = async (body: any, key: string) => {
    if (busy) return;
    setBusy(key);
    setNote(null);
    setTab("results");
    try {
      const r = await api<{ created: number }>(`/api/c/${id}/simulate`, body);
      setNote(r.created ? `Sent. ${r.created} new case${r.created > 1 ? "s" : ""} opened. Watch the desks on the left.` : "Records added. Nothing new to check.");
      setQ("");
    } catch (e) {
      setNote((e as Error).message);
    } finally {
      setBusy(null);
    }
  };

  const needs = snap.approvals;
  const proposed = snap.policies.filter((p) => p.status === "PROPOSED");
  const working = snap.workItems.filter((w) => w.status === "WORKING" || w.status === "QUEUED");
  const done = snap.workItems.filter((w) => w.status === "DONE").slice(0, 25);
  const agentOf = (aid?: string | null) => snap.agents.find((a) => a.id === aid);
  const suggestions: string[] = snap.company.profile.asks ?? [];

  return (
    <div className="flex h-full flex-col">
      <div className="shrink-0 border-b border-line px-5 pb-3 pt-4">
        <h1 className="text-[24px] leading-tight" style={{ fontFamily: "var(--font-display)" }}>
          {greeting()}{snap.company.controller && snap.company.controller !== "You" ? `, ${snap.company.controller}` : ""}
        </h1>
        <div className="mt-2 grid grid-cols-3 gap-2 text-center">
          <Stat label="Need you" value={String(needs.length + proposed.length)} tone={needs.length + proposed.length ? "warn" : undefined} />
          <Stat label="Working" value={String(working.length)} />
          <Stat label="Recovered" value={inrShort(snap.stats.protected)} tone={snap.stats.protected ? "ok" : undefined} />
        </div>
        <div className="mt-3 flex rounded-xl bg-paper p-0.5 text-[13px]">
          {(["results", "chat"] as const).map((t) => (
            <button key={t} onClick={() => setTab(t)} className={cn("flex flex-1 items-center justify-center gap-1.5 rounded-lg py-1.5", tab === t ? "bg-panel font-medium shadow-sm" : "text-ink-2")}>
              {t === "results" ? <CheckCircle2 className="h-3.5 w-3.5" /> : <MessageSquare className="h-3.5 w-3.5" />} {t === "results" ? "Results" : "Conversation"}
              {t === "chat" && msgs.length > 0 && <span className="text-[11px] text-ink-3">{msgs.filter((m) => m.role === "agent").length}</span>}
            </button>
          ))}
        </div>
      </div>

      <div className="scroll-thin min-h-0 flex-1 overflow-y-auto px-5 pb-4">
        {tab === "results" ? (
          <>
            {note && <div className="fade-up mt-4 flex items-center gap-2 rounded-xl border border-teal/30 bg-teal-soft px-3 py-2 text-[13px]"><Zap className="h-4 w-4 text-teal" /> {note}</div>}
            <Group title="Needs you" count={needs.length + proposed.length} accent>
              {needs.map((a) => (
                <ResultRow key={a.id} onClick={() => onOpen(a.work_item_id)} icon={<span className="h-2 w-2 rounded-full bg-saffron" />} title={a.title} sub={a.proposal?.label ?? "Decision"} right={inrShort(a.impact)} />
              ))}
              {proposed.map((p) => (
                <ResultRow key={p.id} onClick={() => onRule(p.id)} icon={<Sparkles className="h-3.5 w-3.5 text-saffron" />} title={p.title} sub="New rule to approve" />
              ))}
              {!needs.length && !proposed.length && <Empty>Nothing waiting. The team will bring anything above your limit here.</Empty>}
            </Group>
            <Group title="Working now" count={working.length}>
              {working.map((w) => {
                const a = agentOf(w.owner);
                return <ResultRow key={w.id} onClick={() => onOpen(w.id)} icon={w.status === "WORKING" ? <Loader2 className="h-3.5 w-3.5 animate-spin text-teal" /> : <CircleDashed className="h-3.5 w-3.5 text-ink-3" />} title={w.title} sub={a ? `${a.name} · ${w.status === "WORKING" ? "checking" : "queued"}` : w.kindLabel} />;
              })}
              {!working.length && <Empty>No open work. Run a scenario below to give the team something to do.</Empty>}
            </Group>
            <Group title="Results" count={snap.stats.done}>
              {done.map((w) => (
                <ResultRow
                  key={w.id}
                  onClick={() => onOpen(w.id)}
                  icon={<span className={cn("h-2 w-2 rounded-full", w.resolution === "executed" ? "bg-leaf" : w.resolution === "rejected" ? "bg-rose" : "bg-line-2")} />}
                  title={w.headline ?? w.title}
                  sub={`${w.title} · ${outcome(w)}`}
                  right={w.resolution === "executed" ? inrShort(w.impact) : undefined}
                />
              ))}
              {!done.length && <Empty>Closed cases show up here with what the team did.</Empty>}
            </Group>
          </>
        ) : (
          <div className="space-y-3 pt-4">
            {!msgs.length && <Empty>Ask anything about your books. The question goes to the teammate whose job it is.</Empty>}
            {msgs.map((m, i) => {
              if (m.role === "user") return <div key={i} className="ml-auto w-fit max-w-[88%] rounded-2xl rounded-tr-sm bg-ink px-3.5 py-2 text-[13px] text-white">{m.content}</div>;
              const a = agentOf(m.meta?.agentId) ?? snap.agents.find((x) => x.name === m.author);
              return (
                <div key={i} className="fade-up flex gap-2">
                  {a ? <AgentAvatar role={a.archetype} icon={a.icon} color={a.color} size={28} /> : <span className="h-7 w-7" />}
                  <div className="min-w-0 max-w-[88%]">
                    <div className="mb-0.5 text-[11px] text-ink-3">{m.author}</div>
                    <div className="rounded-2xl rounded-tl-sm bg-paper px-3.5 py-2 text-[13px] leading-relaxed">{m.content}</div>
                  </div>
                </div>
              );
            })}
            {busy === "ask" && <div className="flex items-center gap-2 text-[12px] text-ink-3"><Loader2 className="h-3.5 w-3.5 animate-spin" /> Finding the right teammate…</div>}
            <div ref={end} />
          </div>
        )}
      </div>

      {/* command bar */}
      <div className="shrink-0 border-t border-line bg-panel px-4 pb-4 pt-3">
        <div className="mb-2 flex items-center gap-1 text-[12px]">
          {(["ask", "simulate"] as const).map((m) => (
            <button key={m} onClick={() => setMode(m)} className={cn("flex items-center gap-1 rounded-full px-2.5 py-1", mode === m ? "bg-ink text-white" : "text-ink-2 hover:bg-paper")}>
              {m === "ask" ? <MessageSquare className="h-3 w-3" /> : <Play className="h-3 w-3" />} {m === "ask" ? "Ask the team" : "Run a scenario"}
            </button>
          ))}
        </div>
        <div className="scroll-thin mb-2 flex gap-1.5 overflow-x-auto pb-0.5">
          {mode === "ask"
            ? suggestions.map((s) => <Chip key={s} onClick={() => ask(s)} disabled={!!busy}>{s}</Chip>)
            : snap.scenarios.map((s) => <Chip key={s.id} onClick={() => simulate({ scenarioId: s.id }, s.id)} disabled={!!busy} title={s.description}>{busy === s.id ? <Loader2 className="h-3 w-3 animate-spin" /> : <Play className="h-3 w-3" />} {s.title}</Chip>)}
          {mode === "simulate" && !snap.scenarios.length && <span className="text-[12px] text-ink-3">Describe an event below and the agents get it as new records.</span>}
        </div>
        <form onSubmit={(e) => { e.preventDefault(); if (mode === "ask") ask(q); else simulate({ text: q }, "text"); }} className="flex items-center gap-2 rounded-2xl border border-line bg-paper/50 py-1.5 pl-4 pr-1.5 focus-within:border-ink-3">
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder={mode === "ask" ? "Ask about your books, cases or rules" : "e.g. Our courier billed 40 deliveries but only 32 went out"}
            className="flex-1 bg-transparent text-sm outline-none placeholder:text-ink-3"
          />
          <button className="grid h-8 w-8 place-items-center rounded-full bg-ink text-white disabled:opacity-30" disabled={!q.trim() || !!busy} aria-label="Send">
            {busy === "text" ? <Loader2 className="h-4 w-4 animate-spin" /> : <ArrowUp className="h-4 w-4" />}
          </button>
        </form>
      </div>
    </div>
  );
}

function Stat({ label, value, tone }: { label: string; value: string; tone?: "warn" | "ok" }) {
  return (
    <div className="rounded-xl border border-line px-2 py-1.5">
      <div className={cn("text-[16px] font-semibold tabular-nums", tone === "warn" && "text-saffron", tone === "ok" && "text-leaf")}>{value}</div>
      <div className="text-[11px] text-ink-3">{label}</div>
    </div>
  );
}

function Group({ title, count, children, accent }: { title: string; count: number; children: React.ReactNode; accent?: boolean }) {
  return (
    <div className="mt-5">
      <div className="mb-1 flex items-center gap-2 text-[13.5px] font-medium">
        <span className={cn(accent && count ? "text-saffron" : "text-ink")}>{title}</span>
        <span className="text-ink-3">{count}</span>
      </div>
      <div className="space-y-0.5">{children}</div>
    </div>
  );
}

function ResultRow({ icon, title, sub, right, onClick }: { icon: React.ReactNode; title: string; sub?: string; right?: string; onClick?: () => void }) {
  return (
    <button onClick={onClick} className="flex w-full items-center gap-2.5 rounded-lg px-2 py-2 text-left hover:bg-paper">
      <span className="grid w-4 shrink-0 place-items-center">{icon}</span>
      <span className="min-w-0 flex-1">
        <span className="block truncate text-[13px]">{title}</span>
        {sub && <span className="block truncate text-[11.5px] text-ink-3">{sub}</span>}
      </span>
      {right && <span className="shrink-0 text-[12px] tabular-nums text-ink-2">{right}</span>}
    </button>
  );
}

function Chip({ children, onClick, disabled, title }: { children: React.ReactNode; onClick: () => void; disabled?: boolean; title?: string }) {
  return (
    <button title={title} disabled={disabled} onClick={onClick} className="flex shrink-0 items-center gap-1 whitespace-nowrap rounded-full border border-line px-2.5 py-1 text-[12px] text-ink-2 hover:border-ink-3 disabled:opacity-50">
      {children}
    </button>
  );
}

const Empty = ({ children }: { children: React.ReactNode }) => <div className="px-2 py-1.5 text-[12.5px] text-ink-3">{children}</div>;
