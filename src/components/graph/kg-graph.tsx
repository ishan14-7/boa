"use client";

/* eslint-disable @typescript-eslint/no-explicit-any */
import dynamic from "next/dynamic";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Eye, EyeOff, Maximize2, Minus, Plus, Search, X } from "lucide-react";
import { cn } from "@/lib/format";

/*
 * The company knowledge graph as a force layout, drawn on canvas: lit spheres
 * coloured by type, label pills, and focus on hover — what you point at and its
 * neighbours stay bright, everything else recedes. Same visual language as the
 * RCA investigation graph.
 */

const ForceGraph2D = dynamic(() => import("./force-impl"), { ssr: false }) as any;

export const KG_COLORS: Record<string, string> = {
  company: "#1b1a17",
  agent: "#0f8b8d",
  process: "#2f6fb3",
  vendor: "#b54708",
  customer: "#2f9e5b",
  system: "#6e6a63",
  bank: "#155eef",
  policy: "#e8771b",
  role: "#c11574",
  risk: "#c8372d",
  metric: "#7a5af8",
  department: "#3d3fbf",
  fact: "#a39d92",
};
const SIZE: Record<string, number> = { company: 9, agent: 6, process: 6, policy: 5, role: 5, risk: 5, system: 5, bank: 5, vendor: 4.5, customer: 4.5, metric: 4, department: 5, fact: 3.5 };
const TYPE_LABEL: Record<string, string> = { company: "Company", agent: "Agent", process: "Process", vendor: "Vendor", customer: "Customer", system: "System", bank: "Bank", policy: "Rule", role: "Person", risk: "Risk", metric: "Metric", department: "Department", fact: "Fact" };
const TRACE = "#e8771b";

export type KGNode = { id: string; type: string; label: string; detail?: string | null; status?: string; created_at?: string; agent?: { archetype: string; color: string; role?: string; status?: string } };
export type KGEdge = { src: string; dst: string; label: string; agent?: boolean };

const idOf = (v: any) => (typeof v === "object" ? v?.id : v);

function shade(hex: string, amt: number) {
  const n = parseInt(hex.slice(1), 16);
  const f = (c: number) => Math.max(0, Math.min(255, Math.round(c + (amt > 0 ? 255 - c : c) * amt)));
  return `rgb(${f(n >> 16)}, ${f((n >> 8) & 255)}, ${f(n & 255)})`;
}

function pill(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  ctx.beginPath();
  if (typeof (ctx as any).roundRect === "function") (ctx as any).roundRect(x, y, w, h, r);
  else ctx.rect(x, y, w, h);
}

export function KGGraph({
  nodes, edges, title = "Company knowledge graph", subtitle, compact = false, freshMs = 6000, onSelect,
}: { nodes: KGNode[]; edges: KGEdge[]; title?: string; subtitle?: string; compact?: boolean; freshMs?: number; onSelect?: (n: KGNode | null) => void }) {
  const fg = useRef<any>(null);
  const host = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState({ width: 600, height: 400 });
  const [hovered, setHovered] = useState<string | null>(null);
  const [selected, setSelected] = useState<string | null>(null);
  const [hiddenTypes, setHiddenTypes] = useState<Set<string>>(new Set());
  const [query, setQuery] = useState("");
  const [legend, setLegend] = useState(!compact);
  const [tick, setTick] = useState(0);

  useEffect(() => {
    const el = host.current;
    if (!el) return;
    const update = () => {
      const r = el.getBoundingClientRect();
      if (r.width > 0 && r.height > 0) setSize({ width: Math.round(r.width), height: Math.round(r.height) });
    };
    update();
    const ro = new ResizeObserver(update);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  // keep node objects stable across refreshes so the layout doesn't jump
  const [cache] = useState(() => new Map<string, any>());
  const data = useMemo(() => {
    const keep = nodes.filter((n) => !hiddenTypes.has(n.type));
    const ids = new Set(keep.map((n) => n.id));
    const out = keep.map((n) => {
      const prev = cache.get(n.id);
      const obj = prev ? Object.assign(prev, n) : { ...n };
      cache.set(n.id, obj);
      return obj;
    });
    const links = edges.filter((e) => ids.has(e.src) && ids.has(e.dst) && e.src !== e.dst).map((e) => ({ source: e.src, target: e.dst, label: e.label, agent: e.agent }));
    return { nodes: out, links };
  }, [nodes, edges, hiddenTypes, cache]);

  useEffect(() => {
    // the graph loads lazily, so wait for it before tuning the forces
    let t: ReturnType<typeof setTimeout>;
    const apply = () => {
      const g = fg.current;
      if (!g) {
        t = setTimeout(apply, 100);
        return;
      }
      g.d3Force("charge")?.strength((n: any) => (n.type === "company" ? -420 : n.type === "process" || n.type === "agent" ? -160 : -90));
      g.d3Force("link")?.distance((l: any) => (l.agent ? 46 : idOf(l.source) === "co" ? 90 : 52)).strength(0.6);
      g.d3ReheatSimulation?.();
    };
    apply();
    return () => clearTimeout(t);
  }, [data]);

  const fit = useCallback((ms = 500) => fg.current?.zoomToFit(ms, compact ? 50 : 70), [compact]);
  useEffect(() => {
    const t = setTimeout(() => fit(600), 900);
    return () => clearTimeout(t);
  }, [nodes.length, fit]);

  // repaint for the "new node" pulse
  useEffect(() => {
    const t = setInterval(() => setTick((x) => x + 1), 400);
    return () => clearInterval(t);
  }, []);
  void tick;

  const q = query.trim().toLowerCase();
  const matches = useMemo(() => (q ? new Set(nodes.filter((n) => `${n.label} ${n.detail ?? ""}`.toLowerCase().includes(q)).map((n) => n.id)) : null), [q, nodes]);
  const focus = hovered ?? selected;
  const near = useMemo(() => {
    if (!focus) return null;
    const s = new Set([focus]);
    for (const l of data.links) {
      const a = idOf(l.source), b = idOf(l.target);
      if (a === focus) s.add(b);
      if (b === focus) s.add(a);
    }
    return s;
  }, [focus, data]);

  const paint = useCallback(
    (n: any, ctx: CanvasRenderingContext2D, scale: number) => {
      if (!Number.isFinite(n.x)) return;
      const color = n.type === "agent" ? n.agent?.color ?? KG_COLORS.agent : KG_COLORS[n.type] ?? KG_COLORS.fact;
      const base = SIZE[n.type] ?? 4;
      const isSel = selected === n.id;
      const lit = near ? near.has(n.id) : matches ? matches.has(n.id) : true;
      const r = base * (isSel ? 1.5 : near?.has(n.id) && n.id === focus ? 1.3 : 1);
      const fresh = n.created_at && Date.now() - Date.parse(n.created_at) < freshMs;
      ctx.save();
      ctx.globalAlpha = lit ? 1 : 0.14;
      if ((fresh || isSel || (matches?.has(n.id) && !near)) && lit) {
        const g = ctx.createRadialGradient(n.x, n.y, r * 0.6, n.x, n.y, r + 9);
        g.addColorStop(0, "rgba(232,119,27,0.32)");
        g.addColorStop(1, "rgba(232,119,27,0)");
        ctx.beginPath();
        ctx.arc(n.x, n.y, r + 9, 0, Math.PI * 2);
        ctx.fillStyle = g;
        ctx.fill();
      }
      const body = ctx.createRadialGradient(n.x - r * 0.32, n.y - r * 0.32, r * 0.06, n.x, n.y, r);
      body.addColorStop(0, shade(color, 0.38));
      body.addColorStop(0.45, color);
      body.addColorStop(1, shade(color, -0.25));
      ctx.beginPath();
      ctx.arc(n.x, n.y, r, 0, Math.PI * 2);
      ctx.fillStyle = body;
      ctx.fill();
      ctx.lineWidth = (isSel ? 1.4 : 0.7) / Math.max(scale, 0.6);
      if (n.status === "inferred") ctx.setLineDash([2 / scale, 2 / scale]);
      ctx.strokeStyle = isSel ? TRACE : n.status === "inferred" ? color : "rgba(255,255,255,0.95)";
      ctx.stroke();
      ctx.setLineDash([]);
      if (n.type === "agent") {
        ctx.beginPath();
        ctx.arc(n.x, n.y, r * 0.38, 0, Math.PI * 2);
        ctx.fillStyle = "rgba(255,255,255,0.9)";
        ctx.fill();
      }
      const always = n.type === "company" || n.type === "process" || n.type === "agent" || n.type === "risk";
      const show = lit && (always || isSel || near?.has(n.id) || matches?.has(n.id) || scale > 1.7 || (compact && nodes.length < 18));
      if (show) {
        const fs = Math.max((n.type === "company" ? 12 : 10) / scale, 1.8);
        ctx.font = `${n.type === "company" ? 600 : 500} ${fs}px ui-sans-serif, -apple-system, system-ui, "Segoe UI", sans-serif`;
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        const text = String(n.label).length > 30 ? `${String(n.label).slice(0, 29)}…` : String(n.label);
        const w = ctx.measureText(text).width + fs * 1.1;
        const y = n.y + r + fs * 1.05;
        pill(ctx, n.x - w / 2, y - fs * 0.78, w, fs * 1.56, fs * 0.5);
        ctx.fillStyle = "rgba(255,255,255,0.96)";
        ctx.fill();
        ctx.lineWidth = 0.6 / scale;
        ctx.strokeStyle = isSel ? "rgba(232,119,27,0.8)" : "rgba(27,26,23,0.12)";
        ctx.stroke();
        ctx.fillStyle = "#1b1a17";
        ctx.fillText(text, n.x, y);
      }
      ctx.restore();
    },
    [selected, near, matches, focus, freshMs, compact, nodes.length],
  );

  const linkLit = (l: any) => !near || (near.has(idOf(l.source)) && near.has(idOf(l.target)) && (idOf(l.source) === focus || idOf(l.target) === focus));
  const types = useMemo(() => Object.keys(KG_COLORS).filter((t) => nodes.some((n) => n.type === t)), [nodes]);
  const sel = nodes.find((n) => n.id === selected) ?? null;
  const selLinks = sel ? edges.filter((e) => e.src === sel.id || e.dst === sel.id) : [];

  return (
    <div className="relative h-full w-full overflow-hidden" style={{ background: "radial-gradient(circle at 50% 40%, var(--graph-glow, #fffdf8) 0%, var(--paper) 70%)" }}>
      <div className="pointer-events-none absolute inset-0 opacity-60" style={{ backgroundImage: "linear-gradient(var(--line) 1px, transparent 1px), linear-gradient(90deg, var(--line) 1px, transparent 1px)", backgroundSize: "40px 40px", maskImage: "radial-gradient(circle at 50% 50%, black 30%, transparent 80%)" }} />
      <div ref={host} className="absolute inset-0">
        <ForceGraph2D
          fgRef={fg}
          width={size.width}
          height={size.height}
          graphData={data}
          backgroundColor="rgba(0,0,0,0)"
          nodeId="id"
          nodeLabel={(n: any) => `${TYPE_LABEL[n.type] ?? n.type}: ${n.label}${n.detail ? ` — ${n.detail}` : ""}`}
          nodeCanvasObject={paint}
          nodePointerAreaPaint={(n: any, color: string, ctx: CanvasRenderingContext2D) => {
            ctx.fillStyle = color;
            ctx.beginPath();
            ctx.arc(n.x, n.y, (SIZE[n.type] ?? 4) + 4, 0, Math.PI * 2);
            ctx.fill();
          }}
          linkColor={(l: any) => (linkLit(l) ? (near ? "rgba(232,119,27,0.85)" : l.agent ? "rgba(15,139,141,0.45)" : "rgba(27,26,23,0.16)") : "rgba(27,26,23,0.04)")}
          linkWidth={(l: any) => (near && linkLit(l) ? 1.8 : l.agent ? 1 : 0.7)}
          linkLineDash={(l: any) => (l.agent ? [3, 3] : null)}
          linkDirectionalParticles={(l: any) => (near && linkLit(l) ? 2 : 0)}
          linkDirectionalParticleWidth={2.2}
          linkDirectionalParticleColor={() => TRACE}
          linkCanvasObjectMode={() => "after"}
          linkCanvasObject={(l: any, ctx: CanvasRenderingContext2D, scale: number) => {
            if (!near || !linkLit(l) || !l.label || !Number.isFinite(l.source.x)) return;
            const x = (l.source.x + l.target.x) / 2, y = (l.source.y + l.target.y) / 2;
            const fs = Math.max(8.5 / scale, 1.4);
            ctx.font = `400 ${fs}px ui-monospace, SFMono-Regular, Menlo, monospace`;
            const w = ctx.measureText(l.label).width + fs;
            pill(ctx, x - w / 2, y - fs * 0.7, w, fs * 1.4, fs * 0.4);
            ctx.fillStyle = "rgba(253,240,227,0.97)";
            ctx.fill();
            ctx.fillStyle = "#9a4a0c";
            ctx.textAlign = "center";
            ctx.textBaseline = "middle";
            ctx.fillText(l.label, x, y);
          }}
          onNodeHover={(n: any) => setHovered(n?.id ?? null)}
          onNodeClick={(n: any) => {
            setSelected(n.id);
            onSelect?.(n);
          }}
          onBackgroundClick={() => {
            setSelected(null);
            onSelect?.(null);
          }}
          onEngineStop={() => fit(400)}
          cooldownTicks={120}
          warmupTicks={40}
          d3VelocityDecay={0.32}
        />
      </div>

      {/* header */}
      <div className={cn("absolute left-3 top-3 flex max-w-[calc(100%-1.5rem)] flex-col gap-2", !compact && "md:left-5 md:top-4")}>
        <div className="rounded-2xl border border-line bg-panel/95 px-3.5 py-2.5 shadow-sm backdrop-blur">
          <div className="text-[13px] font-semibold">{title}</div>
          <div className="text-[11.5px] text-ink-3">{subtitle ?? `${nodes.length} entities · ${edges.length} links`}{nodes.some((n) => n.status === "inferred") ? " · dashed = not yet confirmed" : ""}</div>
        </div>
        {!compact && (
          <label className="flex w-64 max-w-full items-center gap-2 rounded-xl border border-line bg-panel/95 px-3 py-1.5 shadow-sm">
            <Search className="h-3.5 w-3.5 text-ink-3" />
            <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Find a vendor, system, rule…" className="w-full bg-transparent text-[12.5px] outline-none placeholder:text-ink-3" />
            {query && <button onClick={() => setQuery("")}><X className="h-3.5 w-3.5 text-ink-3" /></button>}
          </label>
        )}
      </div>

      {/* legend: click a type to hide or show it */}
      {legend && types.length > 0 && (
        <div className="absolute right-3 top-3 w-44 rounded-2xl border border-line bg-panel/95 p-2.5 shadow-sm backdrop-blur md:right-5 md:top-4">
          <div className="mb-1.5 flex items-center justify-between px-1 text-[10.5px] font-medium uppercase tracking-wide text-ink-3">
            Show <button onClick={() => setLegend(false)} aria-label="Hide legend"><X className="h-3 w-3" /></button>
          </div>
          {types.map((t) => {
            const off = hiddenTypes.has(t);
            const n = nodes.filter((x) => x.type === t).length;
            return (
              <button key={t} onClick={() => setHiddenTypes((s) => { const x = new Set(s); if (x.has(t)) x.delete(t); else x.add(t); return x; })} className={cn("flex w-full items-center gap-2 rounded-lg px-1.5 py-1 text-[12px] hover:bg-paper", off && "opacity-40")}>
                <span className="h-2.5 w-2.5 rounded-full" style={{ background: KG_COLORS[t] }} />
                <span className="flex-1 text-left">{TYPE_LABEL[t] ?? t}</span>
                <span className="text-[11px] text-ink-3">{n}</span>
                {off ? <EyeOff className="h-3 w-3 text-ink-3" /> : <Eye className="h-3 w-3 text-ink-3" />}
              </button>
            );
          })}
        </div>
      )}

      {/* selection */}
      {sel && !compact && (
        <div className="fade-up absolute bottom-16 right-3 w-72 max-w-[calc(100%-1.5rem)] rounded-2xl border border-line bg-panel p-3.5 shadow-lg md:right-5">
          <div className="flex items-center gap-2">
            <span className="h-2.5 w-2.5 rounded-full" style={{ background: sel.type === "agent" ? sel.agent?.color : KG_COLORS[sel.type] }} />
            <span className="text-[11px] font-medium uppercase tracking-wide text-ink-3">{TYPE_LABEL[sel.type] ?? sel.type}{sel.status === "inferred" ? " · not confirmed" : ""}</span>
            <button className="ml-auto" onClick={() => { setSelected(null); onSelect?.(null); }}><X className="h-3.5 w-3.5 text-ink-3" /></button>
          </div>
          <div className="mt-1 text-[14px] font-semibold leading-snug">{sel.label}</div>
          {(sel.detail || sel.agent?.role) && <div className="mt-0.5 text-[12.5px] text-ink-2">{sel.agent?.role ?? sel.detail}</div>}
          {selLinks.length > 0 && (
            <div className="scroll-thin mt-2.5 max-h-40 space-y-1 overflow-y-auto border-t border-line pt-2">
              {selLinks.slice(0, 14).map((e, i) => {
                const other = nodes.find((n) => n.id === (e.src === sel.id ? e.dst : e.src));
                if (!other) return null;
                return (
                  <button key={i} onClick={() => setSelected(other.id)} className="flex w-full items-center gap-1.5 rounded-md px-1 py-0.5 text-left text-[12px] hover:bg-paper">
                    <span className="font-mono text-[10.5px] text-ink-3">{e.src === sel.id ? e.label : `← ${e.label}`}</span>
                    <span className="truncate">{other.label}</span>
                  </button>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* controls */}
      <div className="absolute bottom-3 right-3 flex items-center gap-0.5 rounded-full border border-line bg-panel p-1 shadow-sm md:bottom-4 md:right-5">
        {!legend && <button className="grid h-7 w-7 place-items-center rounded-full hover:bg-paper" onClick={() => setLegend(true)} aria-label="Show legend"><Eye className="h-3.5 w-3.5" /></button>}
        <button className="grid h-7 w-7 place-items-center rounded-full hover:bg-paper" onClick={() => fg.current?.zoom((fg.current?.zoom() ?? 1) / 1.3, 200)} aria-label="Zoom out"><Minus className="h-3.5 w-3.5" /></button>
        <button className="grid h-7 w-7 place-items-center rounded-full hover:bg-paper" onClick={() => fit()} aria-label="Fit"><Maximize2 className="h-3.5 w-3.5" /></button>
        <button className="grid h-7 w-7 place-items-center rounded-full hover:bg-paper" onClick={() => fg.current?.zoom((fg.current?.zoom() ?? 1) * 1.3, 200)} aria-label="Zoom in"><Plus className="h-3.5 w-3.5" /></button>
      </div>
    </div>
  );
}

/** Which process each agent works on, by words in the process label. */
const OWNS: [RegExp, RegExp][] = [
  [/compute_auditor|grant/, /gpu|compute|subsid|grant/i],
  [/revenue_assurance|subscription|rev_rec|project_billing|fee_collection|milestone/, /billing|revenue|usage|subscription|retainer|fees|money comes in|customer/i],
  [/tax|statutory/, /gst|tds|tax/i],
  [/procurement/, /milk|procure/i],
  [/trade_scheme|credit|collections/, /scheme|distributor|receiv|dealer/i],
  [/logistics/, /freight|logistic|transport|courier|shipping/i],
  [/ap_matcher|contract|vendor_kyc|contractor|saas_spend|cloud_cost|expense/, /payable|supplier|purchase|vendor|money goes|contract/i],
  [/bank|cash|gateway|marketplace|refund|fraud/, /bank|cash|gateway|settle|marketplace/i],
];

/** Adds the hired agents as nodes, each linked to the processes it owns. */
export function withAgents(nodes: KGNode[], edges: KGEdge[], agents: { id: string; name: string; archetype: string; color: string; role: string; status?: string }[]) {
  const procs = nodes.filter((n) => ["process", "risk", "bank", "policy"].includes(n.type));
  const outN = [...nodes];
  const outE = [...edges];
  for (const a of agents) {
    const re = OWNS.find(([k]) => k.test(a.archetype))?.[1];
    const targets = re ? procs.filter((p) => re.test(p.label)) : [];
    outN.push({ id: `agent:${a.id}`, type: "agent", label: a.name, agent: { archetype: a.archetype, color: a.color, role: a.role, status: a.status } });
    if (targets.length) targets.slice(0, 4).forEach((t) => outE.push({ src: `agent:${a.id}`, dst: t.id, label: "works on", agent: true }));
    else outE.push({ src: `agent:${a.id}`, dst: "co", label: "works for", agent: true });
  }
  return { nodes: outN, edges: outE };
}
