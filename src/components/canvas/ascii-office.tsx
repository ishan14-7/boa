"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useNow, type LiveHandoff, type Snapshot, type Toast } from "@/lib/client";
import { cn } from "@/lib/format";

/*
 * The same office as the pixel view, as a live character grid. Agents sit at desks, type while
 * they work, say what they're on, walk papers to each other, and queue at your desk when
 * something needs you. Everything is drawn into a 2D buffer of characters, then flushed as spans.
 */

const COLS = 138;
const ROWS = 40;
const LH = 1.18;
const DESK_W = 24;
const NOTE: Record<string, string> = { sources: "the records", findings: "my findings", proposal: "a proposal", approved: "your OK", "auto-approved": "rule says go", closed: "closed" };
const GROUP_ORDER = ["Core", "Payables", "Receivables", "Tax & compliance", "Treasury", "Close & reporting", "Industry"];

type Tone = "dim" | "fg" | "grn" | "amb" | "cyn" | "red" | "pnk";
const COLOR: Record<Tone, string> = { dim: "#4d5e47", fg: "#cfe3c4", grn: "#7bdc65", amb: "#ffb347", cyn: "#67e8f9", red: "#ff6b6b", pnk: "#f9a8d4" };

type Buf = { ch: string[][]; tone: Tone[][] };
const blank = (): Buf => ({ ch: Array.from({ length: ROWS }, () => Array(COLS).fill(" ")), tone: Array.from({ length: ROWS }, () => Array(COLS).fill("dim" as Tone)) });
function put(b: Buf, x: number, y: number, s: string, tone: Tone = "fg") {
  if (y < 0 || y >= ROWS) return;
  for (let i = 0; i < s.length; i++) {
    const cx = x + i;
    if (cx < 0 || cx >= COLS || s[i] === "\u0000") continue;
    b.ch[y][cx] = s[i];
    b.tone[y][cx] = tone;
  }
}
const clip = (s: string, n: number) => (s.length > n ? `${s.slice(0, n - 1)}…` : s);
const pad = (s: string, n: number) => s + " ".repeat(Math.max(0, n - s.length));

function bubble(b: Buf, cx: number, y: number, text: string, tone: Tone) {
  const t = ` ${text} `;
  const x = Math.round(cx - t.length / 2);
  put(b, x, y - 2, "┌" + "─".repeat(t.length) + "┐", tone);
  put(b, x, y - 1, "│" + t + "│", tone);
  put(b, x, y, "└" + "─".repeat(Math.floor(t.length / 2) - 1) + "┬" + "─".repeat(Math.ceil(t.length / 2)) + "┘", tone);
}

type Props = {
  snap: Snapshot;
  handoffs: LiveHandoff[];
  toast: Toast | null;
  selectedAgent: string | null;
  onAgent: (id: string) => void;
  onOpen: (workItemId: string) => void;
  onController: () => void;
};

export function AsciiOffice({ snap, handoffs, toast, selectedAgent, onAgent, onOpen, onController }: Props) {
  const now = useNow(300);
  const box = useRef<HTMLDivElement>(null);
  const [fs, setFs] = useState(12);
  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const fit = () => setFs(Math.max(7, Math.min(16, (el.clientWidth - 20) / (COLS * 0.606))));
    const ro = new ResizeObserver(fit);
    ro.observe(el);
    fit();
    return () => ro.disconnect();
  }, []);

  const [cheers, setCheers] = useState<Record<string, number>>({});
  const [prev] = useState(() => new Map<string, string>());
  useEffect(() => {
    const won: Record<string, number> = {};
    for (const w of snap.workItems) {
      const p = prev.get(w.id);
      if (p && p !== "DONE" && w.status === "DONE" && w.resolution !== "rejected") for (const a of snap.agents) if (a.cards.some((c) => c.work_item_id === w.id)) won[a.id] = Date.now() + 3200;
      prev.set(w.id, w.status);
    }
    // eslint-disable-next-line react-hooks/set-state-in-effect
    if (Object.keys(won).length) setCheers((c) => ({ ...c, ...won }));
  }, [snap, prev]);

  const places = useMemo(() => {
    const sorted = [...snap.agents].sort((a, b) => GROUP_ORDER.indexOf(a.group ?? "Core") - GROUP_ORDER.indexOf(b.group ?? "Core")).slice(0, 12);
    return sorted.map((a, i) => {
      const row = Math.floor(i / 4);
      const x = 36 + (i % 4) * (DESK_W + 1);
      return { a, x, y: 14 + row * 10 };
    });
  }, [snap.agents]);
  const youY = 24;
  const YOU = { x: 3, y: youY };

  const tick = Math.floor(now / 300);
  const frame = useMemo(() => {
    const b = blank();
    // wall
    put(b, 0, 0, "╔" + "═".repeat(COLS - 2) + "╗", "dim");
    for (let y = 1; y < ROWS - 1; y++) { put(b, 0, y, "║", "dim"); put(b, COLS - 1, y, "║", "dim"); }
    put(b, 0, ROWS - 1, "╚" + "═".repeat(COLS - 2) + "╝", "dim");
    put(b, 4, 0, "╡ boa HQ ╞", "grn");
    const d = new Date(now);
    put(b, COLS - 13, 0, `╡ ${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}:${String(d.getSeconds()).padStart(2, "0")} ╞`, "amb");
    // door, window, whiteboard, plant, cat
    ["┌────┐", "│ ┌┐ │", "│ ││ │", "│ └┘o│", "│    │", "│    │", "└────┘"].forEach((l, i) => put(b, 3, 2 + i, l, "dim"));
    put(b, 4, 1, " EXIT ", "grn");
    for (let k = 0; k < 2; k++) {
      const wx = 22 + k * 22;
      ["┌──────┬──────┐", "│ ~~   │      │", "│   ~~ │ ~~   │", "├──────┼──────┤", "│      │      │", "└──────┴──────┘"].forEach((l, i) => put(b, wx, 2 + i, l, "cyn"));
    }
    ["┌──────────────────┐", "│ ▁▃▅▇  ▂▄▆  $$$    │", "│ ███▌  ██▌  ▓▓▒    │", "└──┬────────────┬──┘"].forEach((l, i) => put(b, 70, 2 + i, l, "dim"));
    put(b, 73, 3, "▁▃▅▇", "grn"); put(b, 79, 3, "▂▄▆", "amb");
    put(b, 98, 2, "(", "dim"); put(b, 99, 2, "12", "amb"); put(b, 101, 2, ")", "dim");
    ["  \\|/ ", "  \\|/ ", " _\\|/_", " |___|"].forEach((l, i) => put(b, COLS - 12, 5 + i, l, "grn"));
    put(b, COLS - 12, ROWS - 4, tick % 8 < 6 ? " /\\_/\\ " : " /\\-/\\ ", "amb");
    put(b, COLS - 12, ROWS - 3, "( o.o )zZ", "amb");
    // floor
    for (let y = 10; y < ROWS - 1; y++) if (y % 3 === 0) for (let x = 2; x < COLS - 2; x += 10) put(b, x, y, "· · · ·", "dim");

    // you
    const needs = snap.stats.needsYou;
    ["    (^_^)", "    /|_|\\", "     / \\", "  ┌──────────┐", "  │ ▓▓▓▓░░░░ │", "  └─┬──────┬─┘", "══╧══╧══════╧══"].forEach((l, i) => put(b, YOU.x - 2, YOU.y + i, l, "fg"));
    put(b, YOU.x - 1, YOU.y + 7, needs ? pad(`YOU · ${needs} waiting`, 22) : pad("YOU · all clear", 22), needs ? "amb" : "grn");
    if (needs) put(b, YOU.x + 14, YOU.y + 1, tick % 2 ? "◄ !" : "◄  ", "amb");

    // agents
    const visitors = places.filter((p) => p.a.status === "waiting" && p.a.current);
    const walking = new Set<string>();
    const live = handoffs.filter((h) => now - h.at < 2600 && places.some((p) => p.a.id === h.from) && places.some((p) => p.a.id === h.to));
    live.forEach((h) => walking.add(h.from));
    for (const { a, x, y } of places) {
      const away = a.status === "waiting" && !!a.current;
      const busy = a.status === "working";
      const cheer = (cheers[a.id] ?? 0) > now;
      const sit = walking.has(a.id) || away;
      // monitor
      const scr = away ? "      " : busy ? ["▒░▒░▓▒", "░▓▒▒░▓", "▓▒░▓▒░"][tick % 3] : cheer ? " DONE " : "  ..  ";
      put(b, x + 11, y, "┌──────┐", sit ? "dim" : "fg");
      put(b, x + 11, y + 1, "│" + scr + "│", away ? "dim" : busy ? "grn" : cheer ? "amb" : "dim");
      put(b, x + 11, y + 2, "└──┬┬──┘", sit ? "dim" : "fg");
      // person
      if (!sit) {
        if (cheer) { put(b, x + 1, y, tick % 2 ? "\\(^o^)/" : " (^o^) ", "amb"); put(b, x + 2, y + 1, "/| |\\", "amb"); }
        else if (busy) { put(b, x + 2, y, "(o_o)", "fg"); put(b, x + 1, y + 1, tick % 2 ? "/|_|\\" : "\\|_|/", "fg"); put(b, x + 3, y + 2, "/ \\", "fg"); }
        else { put(b, x + 2, y, "(-_-)", "fg"); put(b, x + 1, y + 1, "/|_|\\", "fg"); put(b, x + 3, y + 2, "/ \\", "fg"); put(b, x + 7, y - 1, tick % 6 < 3 ? "z" : "Z", "dim"); }
      }
      // desk
      put(b, x, y + 3, "═".repeat(DESK_W - 2), "dim");
      put(b, x, y + 4, "╟" + "─".repeat(DESK_W - 4) + "╢", "dim");
      const name = clip(a.name, DESK_W - 3);
      put(b, x + 1, y + 5, pad(name, DESK_W - 3), selectedAgent === a.id ? "amb" : "fg");
      const st = cheer ? "case closed!" : busy ? "working" : away ? "at your desk" : a.status === "queued" ? "up next" : `free${a.done ? ` · ${a.done} done` : ""}`;
      put(b, x + 1, y + 6, pad("● " + st, DESK_W - 3), cheer ? "amb" : busy ? "grn" : away ? "amb" : "dim");
      // what they're on
      if (busy && a.current) bubble(b, x + 3, y - 1, clip(a.current.title, 28), "grn");
      else if (cheer) bubble(b, x + 3, y - 1, "case closed!", "amb");
    }
    // visitors queue at your desk, holding the paper
    visitors.forEach((p, i) => {
      const vx = YOU.x + 20 + i * 8;
      put(b, vx, YOU.y + 1, "(o_o)", "amb");
      put(b, vx - 1, YOU.y + 2, "/|_|\\[!]", "amb");
      put(b, vx + 1, YOU.y + 3, "/ \\", "amb");
      if (i === 0) bubble(b, vx + 2, YOU.y, "needs your OK", "amb");
    });
    // hand-offs: the sender walks a paper to the next desk
    for (const h of live) {
      const f = places.find((p) => p.a.id === h.from)!, t = places.find((p) => p.a.id === h.to)!;
      const k = Math.min(1, (now - h.at) / 2000);
      const wx = Math.round(f.x + 3 + (t.x - 3 - f.x) * k), wy = Math.round(f.y + 3 + (t.y + 3 - f.y - 3) * k);
      put(b, wx, wy, tick % 2 ? " o/" : " o\\", "pnk");
      put(b, wx, wy + 1, "/|[=]", "pnk");
      put(b, wx - 2, wy - 1, pad(NOTE[h.label] ?? h.label, 14), "pnk");
    }
    // toast line
    if (toast && now - toast.at < 6000) { const t = `▸ ${clip(toast.text, 90)}`; put(b, 4, ROWS - 2, t, "cyn"); }
    return b;
  }, [snap, places, handoffs, now, cheers, selectedAgent, toast, tick, YOU.x, YOU.y]);

  const rows = useMemo(() => frame.ch.map((r, y) => {
    const out: { t: string; c: Tone }[] = [];
    r.forEach((ch, x) => {
      const c = frame.tone[y][x];
      const last = out[out.length - 1];
      if (last && last.c === c) last.t += ch; else out.push({ t: ch, c });
    });
    return out;
  }), [frame]);

  const visitors = places.filter((p) => p.a.status === "waiting" && p.a.current);
  const hit = (x: number, y: number, w: number, h: number) => ({ left: `${x}ch`, top: `${y * LH}em`, width: `${w}ch`, height: `${h * LH}em` });

  return (
    <div className="scroll-thin relative h-full overflow-y-auto canvas-bg">
      <div className="mx-auto max-w-[1500px] px-4 pb-24 pt-4 md:px-6">
        <div className="mb-3 flex flex-wrap items-center gap-x-2 gap-y-1 font-mono text-[12px] text-ink-2">
          <span className="rounded border border-line bg-panel px-2 py-0.5">$ boa --office {snap.company.name.toLowerCase()}</span>
          <span className="text-ink-3">{snap.agents.length} agents · {snap.stats.open} open · {snap.stats.done} closed · {snap.stats.needsYou} need you</span>
        </div>
        <div ref={box} className="relative overflow-hidden rounded border border-line bg-[#070906] p-2">
          <div className="relative mx-auto select-none font-mono" style={{ fontSize: fs, lineHeight: LH, width: `${COLS}ch` }}>
            <pre className="m-0 whitespace-pre font-mono" style={{ fontSize: "inherit", lineHeight: "inherit" }} aria-label="ASCII office with the boa agents at their desks">
              {rows.map((r, y) => (
                <div key={y} style={{ height: `${LH}em` }}>
                  {r.map((s, i) => <span key={i} style={{ color: COLOR[s.c] }}>{s.t}</span>)}
                </div>
              ))}
            </pre>
            {places.map(({ a, x, y }) => (
              <button key={a.id} onClick={() => onAgent(a.id)} aria-label={a.name} className={cn("absolute cursor-pointer rounded-sm hover:bg-[#7bdc65]/10", selectedAgent === a.id && "bg-[#7bdc65]/10")} style={hit(x, y - 1, DESK_W, 8)} />
            ))}
            <button onClick={onController} aria-label="Your desk" className="absolute cursor-pointer rounded-sm hover:bg-[#7bdc65]/10" style={hit(YOU.x - 2, YOU.y, 18, 8)} />
            {visitors.map((p, i) => (
              <button key={p.a.id} onClick={() => onOpen(p.a.current!.workItemId)} aria-label={`${p.a.name} has something for you`} className="absolute cursor-pointer rounded-sm hover:bg-[#ffb347]/15" style={hit(YOU.x + 19 + i * 8, YOU.y, 8, 4)} />
            ))}
          </div>
        </div>
        <p className="mt-3 font-mono text-[12px] text-ink-3">click a desk to inspect an agent · click the agent standing at your desk to review the paper they hold</p>
      </div>
    </div>
  );
}
