// Renders docs/architecture.excalidraw to docs/architecture.png (hand-drawn look, Caveat font).
//   node docs/render-architecture.mjs      (needs Playwright + Chrome, and a network for the font)
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { createRequire } from "node:module";

const here = path.dirname(fileURLToPath(import.meta.url));
const doc = JSON.parse(fs.readFileSync(path.join(here, "architecture.excalidraw"), "utf8"));
const els = doc.elements;
const byId = new Map(els.map((e) => [e.id, e]));
const esc = (s) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;");

let minX = 1e9, minY = 1e9, maxX = -1e9, maxY = -1e9;
const grow = (x, y) => { minX = Math.min(minX, x); minY = Math.min(minY, y); maxX = Math.max(maxX, x); maxY = Math.max(maxY, y); };
let body = "";
for (const e of els) {
  if (e.type === "rectangle") {
    grow(e.x, e.y); grow(e.x + e.width, e.y + e.height);
    body += `<rect x="${e.x}" y="${e.y}" width="${e.width}" height="${e.height}" rx="16" fill="${e.backgroundColor}" stroke="${e.strokeColor}" stroke-width="${e.strokeWidth}" ${e.strokeStyle === "dashed" ? 'stroke-dasharray="9 7"' : ""}/>`;
  } else if (e.type === "arrow") {
    const [x1, y1] = [e.x, e.y], [x2, y2] = [e.x + e.points[1][0], e.y + e.points[1][1]];
    grow(x1, y1); grow(x2, y2);
    const ang = Math.atan2(y2 - y1, x2 - x1), hl = 13;
    const head = (x, y, a) => `<path d="M${x} ${y} L${x - hl * Math.cos(a - 0.45)} ${y - hl * Math.sin(a - 0.45)} M${x} ${y} L${x - hl * Math.cos(a + 0.45)} ${y - hl * Math.sin(a + 0.45)}" stroke="${e.strokeColor}" stroke-width="${e.strokeWidth}" fill="none" stroke-linecap="round"/>`;
    body += `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${e.strokeColor}" stroke-width="${e.strokeWidth}" ${e.strokeStyle === "dashed" ? 'stroke-dasharray="8 7"' : ""} stroke-linecap="round"/>`;
    body += head(x2, y2, ang);
    if (e.startArrowhead) body += head(x1, y1, ang + Math.PI);
  } else if (e.type === "text") {
    const c = e.containerId ? byId.get(e.containerId) : null;
    const lines = e.text.split("\n");
    const fs0 = e.fontSize * 1.17;
    if (c) {
      const cx = c.x + c.width / 2, total = lines.length * fs0 * 1.12, y0 = c.y + c.height / 2 - total / 2;
      lines.forEach((l, i) => { body += `<text x="${cx}" y="${y0 + (i + 0.8) * fs0 * 1.12}" text-anchor="middle" font-size="${i === 0 ? fs0 * 1.15 : fs0}" font-weight="${i === 0 ? 700 : 500}" fill="${i === 0 ? "#1e1e1e" : "#343a40"}">${esc(l)}</text>`; });
    } else {
      grow(e.x, e.y); grow(e.x + e.width * 1.1, e.y + e.height);
      lines.forEach((l, i) => { body += `<text x="${e.x}" y="${e.y + (i + 0.85) * fs0}" font-size="${fs0}" font-weight="${e.fontSize > 24 ? 700 : 500}" fill="${e.strokeColor}">${esc(l)}</text>`; });
    }
  }
}
const pad = 40, W = Math.ceil(maxX - minX + pad * 2), H = Math.ceil(maxY - minY + pad * 2);
const html = `<!doctype html><meta charset="utf-8"><link href="https://fonts.googleapis.com/css2?family=Caveat:wght@500;700&display=swap" rel="stylesheet">
<body style="margin:0;background:#fff"><svg id="s" xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="${minX - pad} ${minY - pad} ${W} ${H}" style="font-family:'Caveat',cursive;display:block"><rect x="${minX - pad}" y="${minY - pad}" width="${W}" height="${H}" fill="#fff"/>${body}</svg></body>`;
fs.writeFileSync(path.join(here, "architecture.svg"), html.match(/<svg[\s\S]*<\/svg>/)[0].replace("<svg ", '<svg ').replace(/font-family:'Caveat',cursive/, "font-family:Caveat,cursive"));
const htmlPath = path.join(here, ".arch.html");
fs.writeFileSync(htmlPath, html);
const { chromium } = createRequire(import.meta.url)(process.env.PLAYWRIGHT_PATH || "playwright");
const b = await chromium.launch({ channel: "chrome" });
const p = await b.newPage({ viewport: { width: W, height: H }, deviceScaleFactor: 2 });
await p.goto("file://" + htmlPath);
await p.evaluate(() => document.fonts.ready);
await p.waitForTimeout(800);
await (await p.$("#s")).screenshot({ path: path.join(here, "architecture.png") });
await b.close();
fs.rmSync(htmlPath);
console.log("wrote architecture.png", W, "x", H);
