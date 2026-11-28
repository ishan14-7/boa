"use client";

import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { Pixel, PixelGroup } from "@/components/pixel";
import { useNow, type AgentView, type LiveHandoff, type Snapshot, type Toast } from "@/lib/client";
import { cn } from "@/lib/format";

/*
 * The agent simulation: an office floor. Your desk sits at the top; every
 * teammate has a desk below, grouped by what they do. When work moves, the
 * sender walks a note to the next desk. When something needs you, the agent
 * stands at your desk holding the paper.
 */

const GROUP_ORDER = ["Core", "Payables", "Receivables", "Tax & compliance", "Treasury", "Close & reporting", "Industry"];
const NOTE: Record<string, string> = { sources: "the records", findings: "my findings", proposal: "a proposal", approved: "your OK", "auto-approved": "rule says go", closed: "closed" };

type Props = {
  snap: Snapshot;
  handoffs: LiveHandoff[];
  toast: Toast | null;
  selectedAgent: string | null;
  onAgent: (id: string) => void;
  onOpen: (workItemId: string) => void;
  onController: () => void;
};

export function Office({ snap, handoffs, toast, selectedAgent, onAgent, onOpen, onController }: Props) {
  const now = useNow(500);
  const floor = useRef<HTMLDivElement>(null);
  const desks = useRef(new Map<string, HTMLElement>());
  const [pos, setPos] = useState<Record<string, { x: number; y: number }>>({});

  // cheer when a case an agent worked on closes while you watch
  const [cheers, setCheers] = useState<Record<string, number>>({});
  const [prev] = useState(() => new Map<string, string>());
  useEffect(() => {
    const won: Record<string, number> = {};
    for (const w of snap.workItems) {
      const b = prev.get(w.id);
      if (b && b !== "DONE" && w.status === "DONE" && w.resolution !== "rejected") for (const a of snap.agents) if (a.cards.some((c) => c.work_item_id === w.id)) won[a.id] = Date.now() + 2600;
      prev.set(w.id, w.status);
    }
    // eslint-disable-next-line react-hooks/set-state-in-effect
    if (Object.keys(won).length) setCheers((c) => ({ ...c, ...won }));
  }, [snap, prev]);

  const groups = useMemo(() => {
    const by = new Map<string, AgentView[]>();
    for (const a of snap.agents) {
      const g = a.group ?? "Core";
      by.set(g, [...(by.get(g) ?? []), a]);
    }
    return GROUP_ORDER.filter((g) => by.has(g)).map((g) => ({ name: g, agents: by.get(g)! }));
  }, [snap.agents]);

  // desk centres, relative to the floor, for the walking notes
  useLayoutEffect(() => {
    const measure = () => {
      const f = floor.current;
      if (!f) return;
      const fr = f.getBoundingClientRect();
      const out: Record<string, { x: number; y: number }> = {};
      desks.current.forEach((el, id) => {
        const r = el.getBoundingClientRect();
        out[id] = { x: r.left - fr.left + r.width / 2, y: r.top - fr.top + 34 };
      });
      setPos(out);
    };
    measure();
    const ro = new ResizeObserver(measure);
    if (floor.current) ro.observe(floor.current);
    return () => ro.disconnect();
  }, [groups]);

  const live = handoffs.filter((h) => now - h.at < 3200 && pos[h.from] && pos[h.to]);
  const visitors = snap.agents.filter((a) => a.status === "waiting" && a.current);
  const working = snap.agents.filter((a) => a.status === "working").length;
  const nextFeed = snap.feeds.find((f) => f.position < f.total);
  const toastAgent = toast ? snap.agents.find((a) => a.id === toast.agentId) : undefined;
  const showToast = toast && now - toast.at < 6000;

  return (
    <div className="relative h-full">
      <div className="scroll-thin h-full overflow-y-auto canvas-bg">
        <div ref={floor} className="relative mx-auto max-w-6xl px-4 pb-24 pt-4 md:px-6">
          {/* status line */}
          <div className="mb-4 flex flex-wrap items-center gap-x-2 gap-y-1 text-[13px] text-ink-2">
            <span className="flex items-center gap-1.5 rounded-full border border-line bg-panel px-2.5 py-1 text-[12px]">
              <span className={cn("h-1.5 w-1.5 rounded-full", working ? "animate-pulse bg-teal" : "bg-leaf")} />
              {working ? `${working} working` : "All caught up"}
            </span>
            <span className="text-ink-3">{snap.agents.length} teammates · {snap.stats.open} open · {snap.stats.done} closed</span>
            {nextFeed && <span className="text-ink-3">· next records in {Math.max(0, Math.round((nextFeed.next_at - now) / 1000))}s</span>}
            {snap.company.simulated && <span className="ml-auto rounded-full border border-line bg-panel px-2 py-0.5 text-[11px] text-ink-3">Simulated · not affiliated</span>}
          </div>

          {/* your desk */}
          <div className="flex justify-center">
            <button
              ref={(el) => { if (el) desks.current.set("you", el); else desks.current.delete("you"); }}
              onClick={onController}
              className={cn("relative flex min-w-[260px] items-center gap-3 rounded-2xl border-2 bg-panel px-4 py-3 text-left shadow-sm transition hover:shadow-md", snap.stats.needsYou ? "border-saffron" : "border-line")}
            >
              <div className="grid h-14 w-14 place-items-center rounded-xl bg-paper">
                <Pixel role="you" size={48} mood={snap.stats.needsYou ? "waiting" : "idle"} />
              </div>
              <div className="min-w-0">
                <div className="text-[14px] font-semibold">{snap.company.controller === "You" ? "Your desk" : `${snap.company.controller}’s desk`}</div>
                <div className={cn("text-[12px]", snap.stats.needsYou ? "font-medium text-saffron" : "text-ink-3")}>{snap.stats.needsYou ? `${snap.stats.needsYou} waiting for your OK` : "Nothing needs you"}</div>
              </div>
              {visitors.length > 0 && (
                <div className="ml-2 flex -space-x-2">
                  {visitors.slice(0, 4).map((a) => (
                    <span
                      key={a.id}
                      role="button"
                      title={`${a.name}: ${a.current!.title}`}
                      onClick={(e) => { e.stopPropagation(); onOpen(a.current!.workItemId); }}
                      className="pop-in relative grid h-11 w-11 place-items-center rounded-full border-2 border-saffron bg-saffron-soft"
                    >
                      <Pixel role={a.archetype} color={a.color} size={36} mood="waiting" holding="paper" />
                    </span>
                  ))}
                </div>
              )}
            </button>
          </div>

          {/* teammates by group */}
          {groups.map((g) => (
            <section key={g.name} className="mt-6">
              <div className="mb-2 flex items-center gap-2 px-1 text-[11.5px] font-medium uppercase tracking-wide text-ink-3">
                {g.name} <span className="h-px flex-1 bg-line" />
              </div>
              <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-[repeat(auto-fill,minmax(168px,1fr))]">
                {g.agents.map((a) => (
                  <Desk
                    key={a.id}
                    a={a}
                    selected={selectedAgent === a.id}
                    cheer={(cheers[a.id] ?? 0) > now}
                    away={a.status === "waiting" && !!a.current}
                    onClick={() => onAgent(a.id)}
                    deskRef={(el) => { if (el) desks.current.set(a.id, el); else desks.current.delete(a.id); }}
                  />
                ))}
              </div>
            </section>
          ))}

          {/* walking notes */}
          <svg className="pointer-events-none absolute inset-0 h-full w-full overflow-visible">
            {live.map((h) => {
              const s = pos[h.from], t = pos[h.to];
              const mx = (s.x + t.x) / 2, my = Math.min(s.y, t.y) - 50;
              const path = `M ${s.x} ${s.y} Q ${mx} ${my} ${t.x} ${t.y}`;
              const sender = snap.agents.find((a) => a.id === h.from);
              const label = NOTE[h.label] ?? h.label;
              const w = Math.max(48, label.length * 6.4 + 16);
              const color = h.label === "approved" || h.label === "auto-approved" ? "var(--leaf)" : "var(--teal)";
              return (
                <g key={h.id}>
                  <path d={path} fill="none" stroke={color} strokeWidth={2} strokeDasharray="4 6" opacity={0.7} className="edge-flow" />
                  <g>
                    <animateMotion dur="2s" fill="freeze" path={path} calcMode="spline" keyPoints="0;1" keyTimes="0;1" keySplines="0.4 0 0.3 1" />
                    <animate attributeName="opacity" values="0;1;1;0" keyTimes="0;0.08;0.85;1" dur="2.4s" fill="freeze" />
                    <g transform="translate(-19 -40)" className="px-walking">
                      <g className="px-body">{sender && <PixelGroup role={sender.archetype} color={sender.color} holding="paper" scale={2.4} />}</g>
                    </g>
                    <g transform={`translate(${-w / 2} -60)`}>
                      <rect width={w} height={18} rx={9} fill="var(--panel)" stroke={color} strokeWidth={1.2} />
                      <text x={w / 2} y={12.5} textAnchor="middle" fontSize={10.5} fill="var(--ink)">{label}</text>
                    </g>
                  </g>
                </g>
              );
            })}
          </svg>
        </div>
      </div>
      <div className="pointer-events-none absolute bottom-4 left-1/2 w-max max-w-[calc(100%-2rem)] -translate-x-1/2">
        {showToast && (
          <button key={toast!.at} onClick={() => toast!.workItemId && onOpen(toast!.workItemId)} className="pointer-events-auto fade-up flex items-center gap-3 rounded-2xl bg-ink px-4 py-2.5 text-white shadow-xl">
            {toastAgent && <Pixel role={toastAgent.archetype} color={toastAgent.color} size={28} mood="working" />}
            <span className="truncate text-sm">{toast!.text}</span>
          </button>
        )}
      </div>
    </div>
  );
}

function Desk({ a, selected, cheer, away, onClick, deskRef }: { a: AgentView; selected: boolean; cheer: boolean; away: boolean; onClick: () => void; deskRef: (el: HTMLElement | null) => void }) {
  const working = a.status === "working";
  const status = cheer ? "Case closed" : working ? "Working" : away ? "At your desk" : a.status === "queued" ? "Up next" : "Free";
  const line = working || away ? a.current?.title : a.duty;
  return (
    <button
      ref={deskRef}
      onClick={onClick}
      className={cn(
        "group relative flex flex-col items-center rounded-2xl border bg-panel px-3 pb-3 pt-3 text-center shadow-sm transition hover:-translate-y-0.5 hover:shadow-md",
        selected ? "border-ink" : working ? "border-teal/50" : away ? "border-saffron/50" : "border-line",
      )}
    >
      <div className="relative grid h-[60px] w-[60px] place-items-center rounded-xl" style={{ background: `color-mix(in srgb, ${a.color} 13%, var(--paper))` }}>
        {away ? (
          <span className="text-[10px] leading-tight text-ink-3">at your<br />desk</span>
        ) : (
          <Pixel role={a.archetype} color={a.color} size={52} mood={cheer ? "cheer" : working ? "working" : "idle"} />
        )}
        {/* the desk itself */}
        <span className="absolute -bottom-1.5 left-1/2 h-1.5 w-12 -translate-x-1/2 rounded-full bg-line-2" />
      </div>
      <div className="mt-2.5 w-full truncate text-[13px] font-semibold">{a.name}</div>
      <div className={cn("mt-0.5 flex items-center gap-1 text-[11px]", cheer ? "text-leaf" : working ? "text-teal" : away ? "text-saffron" : "text-ink-3")}>
        <span className={cn("h-1.5 w-1.5 rounded-full", cheer ? "bg-leaf" : working ? "animate-pulse bg-teal" : away ? "bg-saffron" : "bg-line-2")} />
        {status}{!working && !away && a.done ? ` · ${a.done} done` : ""}
      </div>
      {line && <div className={cn("mt-1.5 line-clamp-2 w-full text-[11.5px] leading-snug", working || away ? "text-ink-2" : "text-ink-3")}>{line}</div>}
    </button>
  );
}
