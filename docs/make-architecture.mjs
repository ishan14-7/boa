// Generates docs/architecture.excalidraw (open it at excalidraw.com).  node docs/make-architecture.mjs
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const els = [];
let n = 0;
const id = (p) => `${p}${++n}`;
const C = { blue: "#a5d8ff", green: "#b2f2bb", orange: "#ffd8a8", purple: "#d0bfff", red: "#ffc9c9", yellow: "#fff3bf", teal: "#c3fae8" };

const text = (x, y, t, size = 20, color = "#1e1e1e") =>
  els.push({ type: "text", id: id("t"), x, y, text: t, fontSize: size, fontFamily: 1, strokeColor: color, originalText: t, autoResize: true, width: t.length * size * 0.55, height: size * 1.3 * t.split("\n").length });

/** Rounded box with a bold title and a smaller body, as bound text. */
function box(x, y, w, h, title, body, fill, opts = {}) {
  const bid = id("b"), tid = id("t");
  els.push({
    type: "rectangle", id: bid, x, y, width: w, height: h, roundness: { type: 3 }, backgroundColor: fill, fillStyle: "solid",
    strokeStyle: opts.dashed ? "dashed" : "solid", strokeWidth: opts.thick ? 3 : 2, strokeColor: opts.stroke ?? "#1e1e1e",
    boundElements: [{ id: tid, type: "text" }],
  });
  const t = body ? `${title}\n${body}` : title;
  els.push({ type: "text", id: tid, x: x + 8, y: y + 8, width: w - 16, height: h - 16, text: t, fontSize: opts.size ?? 18, fontFamily: 1, strokeColor: "#1e1e1e", textAlign: "center", verticalAlign: "middle", containerId: bid, originalText: t, autoResize: true });
}

function arrow(x1, y1, x2, y2, label, opts = {}) {
  const aid = id("a");
  const el = { type: "arrow", id: aid, x: x1, y: y1, width: x2 - x1, height: y2 - y1, points: [[0, 0], [x2 - x1, y2 - y1]], endArrowhead: "arrow", strokeStyle: opts.dashed ? "dashed" : "solid", strokeColor: opts.color ?? "#1e1e1e", strokeWidth: 2 };
  if (opts.both) el.startArrowhead = "arrow";
  els.push(el);
  if (label) text((x1 + x2) / 2 - label.length * 4.2 + (opts.dx ?? 0), (y1 + y2) / 2 - 22 + (opts.dy ?? 0), label, 16, "#495057");
}

text(430, 20, "boa: how the system fits together", 32);

// ---- people + interface
box(1090, 70, 270, 100, "You (the controller)", "Approve · Reject · Yes, but…", C.green, { thick: true });
box(470, 70, 520, 100, "Web app (Next.js 16, on Vercel)", "Office · Knowledge graph · Board · Rulebook · Audit trail", C.blue);
arrow(1090, 120, 990, 120, "decide", { dy: -4 });

// ---- sources -> connectors
box(30, 290, 240, 150, "Your records", "CSV · Excel · PDF\nTally XML · JSON\nGoogle Sheets\nPostgres · MySQL · SQLite", C.orange);
box(310, 290, 200, 150, "Connectors", "connectors.ts\nmap every table to\ncanonical records", C.blue);
arrow(270, 365, 310, 365);
arrow(510, 365, 560, 365, "records");

// ---- runtime core
box(560, 250, 430, 120, "Runtime  (runtime.ts)", "pump() takes a lease per case, then advance()\nruns the case through its pipeline of roles", C.purple, { thick: true });
arrow(750, 170, 750, 250, "poll events · decide", { both: true, dx: 110 });
box(560, 410, 205, 110, "Checks", "domain/checks.ts\ndeterministic money math", C.green);
box(785, 410, 205, 110, "Agents", "archetypes.ts\nroles · tools · pipelines", C.blue);
arrow(660, 370, 660, 410);
arrow(890, 370, 890, 410);

// ---- gateway + audit
box(560, 560, 430, 120, "Gateway  authorize()", "tool permissions · money limits\nmaker is not the checker · policy must exist", C.red, { thick: true });
arrow(660, 520, 700, 560);
arrow(890, 520, 850, 560, "every write", { dx: 70 });
box(560, 720, 430, 90, "Audit log  (audit.ts)", "SHA-256 hash chain · append-only · denials logged too", C.teal);
arrow(775, 680, 775, 720);

// ---- model + learning
box(1090, 250, 270, 130, "Language model (optional)", "llm.ts → NVIDIA NIM\ninterviews · mapping · explanations\nfallback: deterministic code", C.yellow, { dashed: true });
arrow(990, 310, 1090, 310, "text only", { dashed: true, dy: -14, dx: 0 });
box(1090, 430, 270, 120, "Learning  maybeLearn()", "two matching corrections\n→ proposed rule you approve", C.purple);
arrow(990, 300, 1090, 460, "", { color: "#9c36b5" });
box(1090, 590, 270, 90, "Rulebook", "approved policies only", C.green);
arrow(1225, 550, 1225, 590);
arrow(1090, 635, 990, 635, "cites", { dx: 0, dy: -4, color: "#9c36b5" });

// ---- database
box(30, 850, 1330, 80, "Database  (libSQL / Turso, SQLite)", "records · work_items · approvals · policies · corrections · events (polled by cursor) · leases · audit_log (update and delete blocked by triggers)", C.teal, { thick: true });
arrow(775, 810, 775, 850, "", { both: true });
arrow(270, 440, 150, 850, "", { dashed: true, color: "#868e96" });
arrow(1225, 680, 1225, 850, "", { dashed: true, color: "#868e96" });

const doc = { type: "excalidraw", version: 2, source: "boa", elements: els, appState: { viewBackgroundColor: "#ffffff", gridSize: null } };
fs.writeFileSync(path.join(here, "architecture.excalidraw"), JSON.stringify(doc, null, 2));
console.log("wrote architecture.excalidraw with", els.length, "elements");
