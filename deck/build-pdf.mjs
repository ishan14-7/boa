// Builds deck/boa-deck.pdf from the slide sources in this folder.
//   node deck/build-pdf.mjs
// Needs Google Chrome (path below, or set CHROME). Fonts load from Google Fonts, so be online.
import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const read = (p) => fs.readFileSync(path.join(here, p), "utf8");
const deck = JSON.parse(read("deck.json"));
const css = read("deck.css");
const shots = path.join(here, "..", "site", "public", "boa");

// Image ids used in the hosted deck -> the same screenshots in the repo.
const IMAGES = {
  "41d0589e7db743173b2f377e07a017ba": "amul.jpg",
  "50b23a4ed9301cf9e9c70b4cf91595d0": "sarvam.jpg",
  "bb7c5cb996a2367c35e2759e496b0936": "amul-knowledge-graph.jpg",
  "34c7b43a565dac3a2c8a1a333d514c13": "amul-board.jpg",
  "62100b6dedac2770f15ed50e87434adc": "amul-rulebook.jpg",
  "9047560a917778550295940ccbec53bb": "amul-audit-trail.jpg",
  "5a373c05bc9b9649c2742bb0053426fa": "onboard.jpg",
  // captured from the running app and site (see deck/assets)
  "f6e42389fad57612decdb7f4a88a2dd8": "../../../deck/assets/site-hero.jpg",
  "e0ffa7d61efbc0097f1c842c31eacdf4": "../../../deck/assets/site-mid.jpg",
  "53b8512da2197e1fcc2d3b54427b1fde": "../../../deck/assets/app-office.jpg",
  "c4c675c9136488ba1ee1fcd702cdc123": "../../../deck/assets/app-graph.jpg",
  "6638d70f9df63071d09c2a4ec2acde39": "../../../deck/assets/app-board.jpg",
  "59bef8bf1c38d5598eb800e1bbff03c2": "../../../docs/architecture.png",
  "41b2f35d53542c934340966c63dc6753": "../../../deck/assets/bo.png",
  "c0436a22c4b64ce33d2c638d460a682e": "../../../deck/assets/mouse.png",
  "537dc350b37e038a86da1432474531c1": "../../../deck/assets/land-hero.jpg",
  "0fdb5a90715f6851ca385bd92d8ba119": "../../../deck/assets/office-px.jpg",
  "b7f7d59c7ba335b729860e35361aef29": "../../../deck/assets/office-ascii.jpg",
  "f3d659b20e845d0a3ce5a74ffdba7676": "../../../deck/assets/land-ascii.jpg",
  "b78bf558dece2dacd9c9454267d7360b": "../../../deck/assets/app-case.jpg",
};

const ICONS = {
  Book: '<path d="M4 5a2 2 0 0 1 2-2h13v16H6a2 2 0 0 0-2 2z M4 5v16"/>',
  Search: '<circle cx="11" cy="11" r="7"/><path d="M21 21l-4.5-4.5"/>',
  Lock: '<rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/>',
  Lightbulb: '<path d="M9 18h6 M10 21h4 M12 3a6 6 0 0 0-4 10.5c.8.8 1 1.5 1 2.5h6c0-1 .2-1.7 1-2.5A6 6 0 0 0 12 3z"/>',
  Database: '<ellipse cx="12" cy="5" rx="8" ry="3"/><path d="M4 5v14c0 1.7 3.6 3 8 3s8-1.3 8-3V5 M4 12c0 1.7 3.6 3 8 3s8-1.3 8-3"/>',
  Check: '<path d="M5 12l5 5L20 7"/>',
  Chart: '<path d="M4 20V4 M4 20h16 M8 16v-5 M12 16V8 M16 16v-3"/>',
  Activity: '<path d="M3 12h4l3-8 4 16 3-8h4"/>',
  Trust: '<path d="M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z M9 12l2 2 4-4"/>',
  Key: '<circle cx="8" cy="15" r="4"/><path d="M11 12l9-9 M16 7l3 3"/>',
  Users: '<circle cx="9" cy="8" r="3.5"/><path d="M2 20c0-4 3-6 7-6s7 2 7 6"/><circle cx="17" cy="9" r="2.5"/>',
  Warning: '<path d="M12 3L2 20h20z M12 10v5 M12 18v.5"/>',
  Code: '<path d="M8 7l-5 5 5 5 M16 7l5 5-5 5"/>',
  Link: '<path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1 M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1"/>',
  Lightning: '<path d="M13 2L4 14h7l-1 8 9-12h-7z"/>',
  Globe: '<circle cx="12" cy="12" r="10"/><path d="M2 12h20 M12 2c3 3 3 17 0 20 M12 2c-3 3-3 17 0 20"/>',
};

const slides = deck.order.map((id) => {
  let h = read(`slides/${id}.html`);
  h = h.replace(/\/_blob\/([0-9a-f]{32})/g, (_, k) => "file://" + path.join(shots, IMAGES[k] ?? "missing.jpg"));
  h = h.replace(/<x-icon name="(\w+)"([^>]*)><\/x-icon>/g, (_, n, rest) => {
    const style = (rest.match(/style="([^"]*)"/) ?? [, ""])[1];
    return `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" style="${style}; flex:none">${ICONS[n] ?? ""}</svg>`;
  });
  return h;
});

const html = `<!doctype html><html><head><meta charset="utf-8"><title>${deck.title}</title>
${Object.values(deck.faces).map((f) => `<link rel="stylesheet" href="${f.href}">`).join("\n")}
<style>
${css}
@page { size: 1920px 1080px; margin: 0; }
html, body { margin: 0; padding: 0; counter-reset: page; }
section { position: relative; width: 1920px; height: 1080px; box-sizing: border-box; overflow: hidden; break-after: page; }
aside { display: none; }
* { animation: none !important; }
x-shape { display: block; }
x-shape[kind="ellipse"] { border-radius: 50%; }
x-shape[kind="arrow-right"] { clip-path: polygon(0 30%, 60% 30%, 60% 0, 100% 50%, 60% 100%, 60% 70%, 0 70%); }
x-shape[kind="arrow-down"] { clip-path: polygon(30% 0, 70% 0, 70% 60%, 100% 60%, 50% 100%, 0 60%, 30% 60%); }
</style></head><body>
${slides.join("\n")}
</body></html>`;

const htmlPath = path.join(here, "dist.html");
fs.writeFileSync(htmlPath, html);
const chrome = process.env.CHROME || "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome";
const out = path.join(here, "boa-deck.pdf");
execFileSync(chrome, ["--headless=new", "--disable-gpu", "--no-pdf-header-footer", "--virtual-time-budget=15000", "--allow-file-access-from-files", `--print-to-pdf=${out}`, "file://" + htmlPath], { stdio: "inherit" });
fs.rmSync(htmlPath);
console.log("wrote", out);
