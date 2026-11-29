"use client";

/*
 * Bo, boa's mascot: a small pixel boa constrictor, coiled on a stack of papers (the books),
 * tongue flicking, one eye blinking. Drawn as SVG rects from a character map so it stays crisp.
 * `AsciiBoa` is the same snake in plain text for the terminal theme.
 */

const MAP = [
  "..........dddddd..........",
  "........ddggggggdddd......",
  ".......dggggggggggggdd....",
  ".......dggwkgggwkggggggd..",
  ".......dggwkgggwkgggggggd.",
  ".......dggggggggggggkgkgd",
  "........dgglllllllllllgdr.",
  ".........dglllllllllllgdrr",
  "..........dggggggggggdd.r.",
  "...........dgggggggdd.....",
  "....dddddddgggggggdddddd..",
  "..ddgggggggggggggggggggggd",
  ".dgggpgggpgggpgggpgggpggd.",
  "dggglllllllllllllllllllgd.",
  "dgglllllllllllllllllllllgd",
  ".dgggggggggggggggggggggd..",
  "..ddggpgggpgggpgggpgggd...",
  "....ddddgggggggggggddd....",
  "......ddddddddddddddd.....",
  "..bbbbbbbbbbbbbbbbbbbbbb..",
  "..bwwwwwwwwwwwwwwwwwwwwb..",
  "...bbbbbbbbbbbbbbbbbbbb...",
];
const PAL: Record<string, string> = { d: "#245c2f", g: "#4fae52", l: "#bfe3b0", p: "#7a5230", w: "#ffffff", k: "#151515", r: "#e5484d", b: "#9a7b4f" };

export function BoaMascot({ size = 160, className = "" }: { size?: number; className?: string }) {
  const w = MAP[0].length, h = MAP.length;
  const rects: { x: number; y: number; c: string; w: number }[] = [];
  MAP.forEach((row, y) => {
    let x = 0;
    while (x < row.length) {
      const ch = row[x];
      if (ch === "." || !PAL[ch]) { x++; continue; }
      let n = 1;
      while (x + n < row.length && row[x + n] === ch) n++;
      rects.push({ x, y, c: PAL[ch], w: n });
      x += n;
    }
  });
  return (
    <svg viewBox={`0 0 ${w} ${h}`} width={size} height={(size * h) / w} className={className} shapeRendering="crispEdges" role="img" aria-label="Bo, the boa constrictor">
      <ellipse cx={w / 2} cy={h - 0.4} rx={w / 2.3} ry={0.7} fill="rgba(0,0,0,.12)" />
      <g className="bo-sway">
        {rects.map((r, i) => <rect key={i} x={r.x} y={r.y} width={r.w} height={1} fill={r.c} />)}
      </g>
      {/* blinking lids over the eyes */}
      <g className="bo-blink" fill="#4fae52">
        <rect x={10} y={3} width={2} height={2} /><rect x={15} y={3} width={2} height={2} />
      </g>
      {/* tongue flick */}
      <g className="bo-flick" fill="#e5484d"><rect x={24} y={5} width={2} height={1} /><rect x={25} y={4} width={1} height={1} /></g>
    </svg>
  );
}

export const ASCII_BOA = [
  "        ______        ",
  "      /  o  o  \\_/>   ",
  "     |    __     |    ",
  "      \\__/  \\___/     ",
  "    _.-'~~~~~~~~'-._  ",
  "   / ~ ~ ~ ~ ~ ~ ~  \\ ",
  "  ( ~ ~ ~ ~ ~ ~ ~ ~ ~ )",
  "   \\_~_~_~_~_~_~_~_~_/",
  "    '-.__________.-'  ",
].join("\n");

export function AsciiBoa({ className = "" }: { className?: string }) {
  return <pre className={`leading-[1.05] text-[inherit] ${className}`} aria-label="Bo, the boa constrictor">{ASCII_BOA}</pre>;
}

const MOUSE = [
  "..ee..ee....",
  ".eeggggee...",
  "gkgggggggg..",
  "gggggggggggt",
  ".ggggggggg.t",
  "..ff...ff.tt",
];
const MPAL: Record<string, string> = { g: "#9aa0a6", e: "#f4a6b5", k: "#111111", f: "#6c7075", t: "#d3a0a8" };

/** A pixel mouse: the thing nibbling at the pantry (and at your books). */
export function PixelMouse({ size = 56, className = "" }: { size?: number; className?: string }) {
  return (
    <svg viewBox="0 0 12 6" width={size} height={size / 2} className={className} shapeRendering="crispEdges" role="img" aria-label="a mouse">
      {MOUSE.flatMap((row, y) => [...row].map((c, x) => (MPAL[c] ? <rect key={`${x}-${y}`} x={x} y={y} width={1} height={1} fill={MPAL[c]} /> : null)))}
    </svg>
  );
}
