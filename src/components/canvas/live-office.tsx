"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import "@/app/hq.css";
import { Pixel } from "@/components/pixel";
import { Backdrop } from "@/components/hq/office/backdrop";
import { Desk, type ScreenKind } from "@/components/hq/office/desk";
import { useNow, type AgentView, type LiveHandoff, type Snapshot, type Toast } from "@/lib/client";
import { cn } from "@/lib/format";

/*
 * The live office. The same pixel room as /office, but driven by the company's real state:
 * working agents sit at their desks with the screen on and say what they're on, an agent
 * with something for you walks over to your desk holding the paper, hand-offs between
 * agents are walked across the floor, and a closed case gets a cheer.
 */

const W = 320;
const H = 180;
const GROUP_ORDER = ["Core", "Payables", "Receivables", "Tax & compliance", "Treasury", "Close & reporting", "Industry"];
const ROW_CX = [[90, 142, 194, 246], [116, 168, 220, 272], [90, 142, 194, 246]];
const ROW_TOP_2 = [106, 140];
const ROW_TOP_3 = [92, 120, 148];
const KINDS: Record<string, ScreenKind> = {
  steward: "sync", compute_auditor: "terminal", contract_analyst: "doc", ap_matcher: "sheet", logistics_auditor: "trips",
  tax_compliance: "email", liaison: "email", procurement_auditor: "sheet", trade_scheme: "doc", revenue_assurance: "sheet", controls_lead: "doc",
};
const CYCLE: ScreenKind[] = ["sync", "terminal", "doc", "sheet", "trips", "email"];
const NOTE: Record<string, string> = { sources: "the records", findings: "my findings", proposal: "a proposal", approved: "your OK", "auto-approved": "rule says go", closed: "closed" };

const pct = (v: number, of: number) => `${(v / of) * 100}%`;
const clip = (s: string, n: number) => (s.length > n ? `${s.slice(0, n - 1)}…` : s);

type Place = { id: string; cx: number; top: number; agent: AgentView; kind: ScreenKind };

type Props = {
  snap: Snapshot;
  handoffs: LiveHandoff[];
  toast: Toast | null;
  selectedAgent: string | null;
  onAgent: (id: string) => void;
  onOpen: (workItemId: string) => void;
  onController: () => void;
};

export function LiveOffice({ snap, handoffs, toast, selectedAgent, onAgent, onOpen, onController }: Props) {
  const now = useNow(400);
  const stage = useRef<HTMLDivElement>(null);
  const [unit, setUnit] = useState(4);
  useEffect(() => {
    const el = stage.current;
    if (!el) return;
    const ro = new ResizeObserver(() => setUnit(el.clientWidth / W));
    ro.observe(el);
    setUnit(el.clientWidth / W);
    return () => ro.disconnect();
  }, []);

  // cheer when a case an agent worked on closes while you watch
  const [cheers, setCheers] = useState<Record<string, number>>({});
  const [prev] = useState(() => new Map<string, string>());
  useEffect(() => {
    const won: Record<string, number> = {};
    for (const w of snap.workItems) {
      const b = prev.get(w.id);
      if (b && b !== "DONE" && w.status === "DONE" && w.resolution !== "rejected") for (const a of snap.agents) if (a.cards.some((c) => c.work_item_id === w.id)) won[a.id] = Date.now() + 3200;
      prev.set(w.id, w.status);
    }
    // eslint-disable-next-line react-hooks/set-state-in-effect
    if (Object.keys(won).length) setCheers((c) => ({ ...c, ...won }));
  }, [snap, prev]);

  // the printer prints a page for every hand-off
  const printed = useRef(0);
  const [printing, setPrinting] = useState(0);
  useEffect(() => {
    if (handoffs.length > printed.current) { printed.current = handoffs.length; setPrinting((n) => n + 1); }
  }, [handoffs.length]);

  // idle teammates chat between cases, so the floor feels alive
  const CHAT = ["chai at 4?", "that GSTIN looks odd", "all tied out!", "who has PO-1187?", "close is near", "rupees match rupees", "ping me on duplicates", "nice catch!"];
  const [chat, setChat] = useState<{ id: string; text: string; until: number } | null>(null);
  const idle = useRef<string[]>([]);

  const places = useMemo<Place[]>(() => {
    const sorted = [...snap.agents].sort((a, b) => GROUP_ORDER.indexOf(a.group ?? "Core") - GROUP_ORDER.indexOf(b.group ?? "Core"));
    const three = sorted.length > 8;
    const tops = three ? ROW_TOP_3 : ROW_TOP_2;
    return sorted.slice(0, 12).map((agent, i) => {
      const row = Math.floor(i / 4);
      return { id: agent.id, cx: ROW_CX[row][i % 4], top: tops[row], agent, kind: KINDS[agent.archetype] ?? CYCLE[i % CYCLE.length] };
    });
  }, [snap.agents]);
  useEffect(() => { idle.current = snap.agents.filter((a) => a.status === "idle").map((a) => a.id); }, [snap.agents]);
  useEffect(() => {
    const t = setInterval(() => {
      const pool = idle.current;
      if (!pool.length) return;
      setChat({ id: pool[Math.floor(Math.random() * pool.length)], text: CHAT[Math.floor(Math.random() * CHAT.length)], until: Date.now() + 3200 });
    }, 4800);
    return () => clearInterval(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const youTop = snap.agents.length > 8 ? 148 : 140;
  const YOU = { cx: 44, top: youTop };

  const byId = useMemo(() => new Map(places.map((p) => [p.id, p])), [places]);
  const live = handoffs.filter((h) => now - h.at < 2600 && byId.has(h.from) && byId.has(h.to));
  const walking = new Set(live.map((h) => h.from));
  const visitors = places.filter((p) => p.agent.status === "waiting" && p.agent.current);
  const working = snap.agents.filter((a) => a.status === "working").length;
  const nextFeed = snap.feeds.find((f) => f.position < f.total);
  const toastAgent = toast ? snap.agents.find((a) => a.id === toast.agentId) : undefined;
  const showToast = toast && now - toast.at < 6000;
  const clock = new Date(now);
  const minutes = clock.getHours() * 60 + clock.getMinutes();
  const px = (n: number) => Math.round(unit * n);

  return (
    <div className="scroll-thin relative h-full overflow-y-auto canvas-bg">
      <div className="relative mx-auto max-w-[1400px] px-4 pb-24 pt-4 md:px-6">
        <div className="mb-3 flex flex-wrap items-center gap-x-2 gap-y-1 text-[13px] text-ink-2">
          <span className="flex items-center gap-1.5 rounded-full border border-line bg-panel px-2.5 py-1 text-[12px]">
            <span className={cn("h-1.5 w-1.5 rounded-full", working ? "animate-pulse bg-teal" : "bg-leaf")} />
            {working ? `${working} working` : "All caught up"}
          </span>
          <span className="text-ink-3">{snap.agents.length} teammates · {snap.stats.open} open · {snap.stats.done} closed</span>
          {nextFeed && <span className="text-ink-3">· next records in {Math.max(0, Math.round((nextFeed.next_at - now) / 1000))}s</span>}
          {snap.company.simulated && <span className="ml-auto rounded-full border border-line bg-panel px-2 py-0.5 text-[11px] text-ink-3">Simulated · not affiliated</span>}
        </div>

        <div className="overflow-hidden rounded-[22px] border-4 border-white shadow-[0_6px_0_rgb(31_59_90/0.14)] ring-1 ring-[#1f3b5a]/10">
          <div ref={stage} className="relative aspect-video w-full select-none" style={{ backgroundColor: "#f3ead7" }}>
            <Backdrop sky="#7cc8f2" lampsOn={false} doorOpen={false} minutes={minutes} printing={printing} brewing={working > 0} />

            {/* agent desks */}
            {places.map((p) => {
              const a = p.agent;
              const away = a.status === "waiting" && !!a.current;
              return (
                <div
                  key={p.id}
                  role="button"
                  tabIndex={0}
                  onClick={() => onAgent(p.id)}
                  onKeyDown={(e) => e.key === "Enter" && onAgent(p.id)}
                  className="group absolute cursor-pointer"
                  style={{ left: pct(p.cx - 24, W), top: pct(p.top - 14, H), width: pct(48, W), height: pct(32, H), zIndex: p.top + 18 }}
                >
                  <Desk kind={p.kind} on={!away} booting={false} accent={a.color} />
                  <span
                    className={cn("pointer-events-none absolute left-1/2 -translate-x-1/2 whitespace-nowrap rounded-md px-1.5 py-0.5 font-semibold text-white", selectedAgent === p.id ? "bg-[#c2410c]" : "bg-[#1f3b5a]/90")}
                    style={{ bottom: "6%", fontSize: Math.max(9, unit * 3.1) }}
                  >
                    {a.name}
                  </span>
                </div>
              );
            })}

            {/* your desk */}
            <button
              type="button"
              onClick={onController}
              className="absolute"
              style={{ left: pct(YOU.cx - 24, W), top: pct(YOU.top - 14, H), width: pct(48, W), height: pct(32, H), zIndex: YOU.top + 18 }}
              aria-label="Your desk"
            >
              <Desk kind="doc" on booting={false} accent="#1a1714" />
              <span
                className={cn("pointer-events-none absolute left-1/2 -translate-x-1/2 whitespace-nowrap rounded-md px-1.5 py-0.5 font-semibold text-white", snap.stats.needsYou ? "bg-[#c2410c]" : "bg-[#1a1714]")}
                style={{ bottom: "6%", fontSize: Math.max(9, unit * 3.1) }}
              >
                {snap.stats.needsYou ? `Your desk · ${snap.stats.needsYou} waiting` : "Your desk"}
              </span>
            </button>

            {/* you */}
            <Person x={YOU.cx - 8} y={YOU.top + 3} px={px}>
              <Pixel role="you" size={px(16)} mood={snap.stats.needsYou ? "waiting" : "idle"} />
            </Person>

            {/* agents at their seats */}
            {places.map((p) => {
              const a = p.agent;
              const away = a.status === "waiting" && !!a.current;
              if (away || walking.has(p.id)) return null;
              const cheer = (cheers[p.id] ?? 0) > now;
              const busy = a.status === "working";
              const say = cheer ? "Case closed!" : busy && a.current ? clip(a.current.title, 30) : chat && chat.id === p.id && chat.until > now ? chat.text : null;
              return (
                <Person key={p.id} x={p.cx - 8} y={p.top + 3} px={px} say={say} sayTone={cheer ? "good" : busy ? "work" : "work"}>
                  <Pixel role={a.archetype} color={a.color} size={px(16)} mood={cheer ? "cheer" : busy ? "working" : "idle"} />
                </Person>
              );
            })}

            {/* agents standing at your desk with something for you */}
            {visitors.map((p, i) => (
              <Person
                key={`v${p.id}`}
                x={i === 0 ? 80 : 30 + (i - 1) * 28}
                y={i === 0 ? YOU.top + 12 : YOU.top + 27}
                px={px}
                say={i === 0 ? "Needs your OK" : null}
                sayTone="ask"
                onClick={() => onOpen(p.agent.current!.workItemId)}
              >
                <Pixel role={p.agent.archetype} color={p.agent.color} size={px(16)} mood="waiting" holding="paper" />
              </Person>
            ))}

            {/* hand-offs: the sender walks the note over */}
            {live.map((h) => {
              const from = byId.get(h.from)!, to = byId.get(h.to)!;
              return <Walker key={h.id} from={{ x: from.cx - 8, y: from.top + 3 }} to={{ x: to.cx - 30, y: to.top + 6 }} label={NOTE[h.label] ?? h.label} agent={from.agent} px={px} />;
            })}

            {/* a quiet floor: tell people what they're looking at */}
            {places.length === 0 && <div className="absolute inset-0 grid place-items-center text-sm text-ink-3">No teammates yet</div>}
          </div>
        </div>
        <p className="mt-3 px-1 text-[12.5px] text-ink-3">Click a desk to see what a teammate is doing. When someone stands at your desk with a paper, click them to review it.</p>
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

function Person({ x, y, px, say, sayTone, onClick, children }: { x: number; y: number; px: (n: number) => number; say?: string | null; sayTone?: "work" | "ask" | "good"; onClick?: () => void; children: React.ReactNode }) {
  const tone = sayTone === "ask" ? "border-[#c2410c] text-[#c2410c]" : sayTone === "good" ? "border-[#3f8a2f] text-[#3f8a2f]" : "border-[#1f3b5a] text-[#1f3b5a]";
  return (
    <div
      onClick={onClick}
      className={cn("absolute", onClick ? "cursor-pointer" : "pointer-events-none")}
      style={{ left: pct(x, W), top: pct(y, H), zIndex: Math.round(y) + 1, transform: "translate(-50%, -100%)" }}
    >
      {say && (
        <div className="absolute bottom-full left-1/2 z-10 mb-1 -translate-x-1/2 whitespace-nowrap">
          <div className={cn("px-say relative rounded-lg border-2 bg-white px-2 py-1 font-semibold leading-none shadow-[0_2px_0_rgb(31_59_90/0.2)]", tone)} style={{ fontSize: Math.max(10, px(3.4)), animationDuration: "0.4s", animationIterationCount: 1 }}>
            {say}
            <span className={cn("absolute left-1/2 top-full -mt-px size-2 -translate-x-1/2 -translate-y-1/2 rotate-45 border-b-2 border-r-2 bg-white", tone)} />
          </div>
        </div>
      )}
      {children}
    </div>
  );
}

function Walker({ from, to, label, agent, px }: { from: { x: number; y: number }; to: { x: number; y: number }; label: string; agent: AgentView; px: (n: number) => number }) {
  const [at, setAt] = useState(from);
  useEffect(() => {
    const id = requestAnimationFrame(() => setAt(to));
    return () => cancelAnimationFrame(id);
  }, [to]);
  return (
    <div
      className="pointer-events-none absolute"
      style={{ left: pct(at.x, W), top: pct(at.y, H), zIndex: 900, transform: "translate(-50%, -100%)", transition: "left 2s linear, top 2s linear" }}
    >
      <div className="absolute bottom-full left-1/2 mb-1 -translate-x-1/2 whitespace-nowrap rounded-full border-2 border-[#2f7f6f] bg-white px-2 py-0.5 font-semibold text-[#1f3b5a]" style={{ fontSize: Math.max(10, px(3.2)) }}>{label}</div>
      <div className="px-run">
        <Pixel role={agent.archetype} color={agent.color} size={px(16)} mood="walking" holding="paper" />
      </div>
    </div>
  );
}
