// boa's own pixel employees, drawn on a 16x16 grid (viewBox "0 -1 16 17").
// Built from the same hair / face / body rows as the app's src/components/pixel.tsx.
// Each rect is [x, y, width, height, fill].

export type Rect = [number, number, number, number, string];

const HAIR: Record<string, string[]> = {
  short: ["................", "................", ".....kkkkkk.....", "....khhhhhhk....", "...khhhhhhhhk...", "...khsshhsshk..."],
  bob: ["................", ".....kkkkkk.....", "....khhhhhhk....", "...khhhhhhhhk...", "...khhhhhhhhk...", "...khsssssshk..."],
  bun: ["......kkkk......", ".....khhhhk.....", "....kkhhhhkk....", "...khhhhhhhhk...", "...khhhhhhhhk...", "...khsssssshk..."],
  side: ["................", "................", "....kkkkkkk.....", "...khhhhhhhhk...", "...khhhhhhssk...", "...khssssssk...."],
  cap: ["................", "................", ".....kkkkkk.....", "....khhhhhhk....", "...khhhhhhhhkkk.", "...ksssssssk...."],
  headset: ["................", ".....kkkkkk.....", "....kkhhhhkk....", "...kkhhhhhhkk...", "..kkhhhhhhhhkk..", "..kksssssssskk.."],
};
const FACE = ["...kskssssksk...", "...ksssssssk....", "...kssswwssk....", "....kkkkkkk....."];
const BODY = ["...kkaaaaaakk...", "..kaaaaaaaaaak..", "..kaabaaaabaak..", "..ksaaaaaaaask..", "...kaaaaaaaak...", "...kkkk..kkkk..."];

type Look = { hair: string; hairColor: string; skin: string; shirt: string; shirt2: string; prop?: Rect[] };

function build(l: Look) {
  const pal: Record<string, string> = { k: "#2a2420", h: l.hairColor, s: l.skin, w: "#ffffff", a: l.shirt, b: l.shirt2 };
  const body: Rect[] = [];
  [...HAIR[l.hair], ...FACE, ...BODY].forEach((row, y) => {
    let x = 0;
    while (x < 16) {
      const ch = row[x];
      if (!pal[ch]) { x++; continue; }
      let w = 1;
      while (x + w < 16 && row[x + w] === ch) w++;
      body.push([x, y, w, 1, pal[ch]]);
      x += w;
    }
  });
  if (l.prop) body.push(...l.prop);
  // a blink paints skin over both eyes
  return { body, blink: [[4, 6, 1, 1, l.skin], [10, 6, 1, 1, l.skin]] as Rect[] };
}

export const SPRITES: Record<string, { body: Rect[]; blink: Rect[] }> = {
  "agent.capacity": build({ hair: "bob", hairColor: "#2b1d16", skin: "#e8b48a", shirt: "#f5c518", shirt2: "#c99a0e", prop: [[10, 11, 4, 3, "#f5e6c8"], [10, 12, 4, 1, "#d8b977"]] }),
  "agent.compute": build({ hair: "short", hairColor: "#1b120c", skin: "#c98d62", shirt: "#9a6a44", shirt2: "#6e4528", prop: [[10, 11, 3, 3, "#1d2939"], [11, 12, 1, 1, "#5eead4"]] }),
  "agent.budget": build({ hair: "bun", hairColor: "#1f1410", skin: "#a8714a", shirt: "#7a5af8", shirt2: "#5f43d6", prop: [[10, 11, 4, 3, "#ffffff"], [11, 12, 1, 2, "#7a5af8"], [12, 11, 1, 3, "#22c55e"]] }),
  "agent.finance": build({ hair: "side", hairColor: "#3a2a20", skin: "#f0c49c", shirt: "#26272b", shirt2: "#111113", prop: [[10, 11, 4, 3, "#fff7e0"], [10, 11, 4, 1, "#c8a96a"]] }),
  "agent.policy": build({ hair: "headset", hairColor: "#22160f", skin: "#c98d62", shirt: "#8a6bc0", shirt2: "#2f2b4d", prop: [[10, 10, 3, 4, "#93c5fd"], [11, 11, 1, 2, "#1d4ed8"]] }),
  "agent.vendor": build({ hair: "cap", hairColor: "#3f4f86", skin: "#e8b48a", shirt: "#3f4f86", shirt2: "#55555e", prop: [[10, 11, 4, 3, "#ffffff"], [10, 11, 4, 1, "#c6d600"]] }),
  you: build({ hair: "bob", hairColor: "#1f1410", skin: "#a8714a", shirt: "#1a1714", shirt2: "#000000" }),
};

// boa's mark: a pixel "b" with a lime dot, on a 5x7 grid.
export const LOGO: Rect[] = [[0, 0, 1, 7, "#1b1a17"], [1, 3, 3, 1, "#1b1a17"], [1, 6, 3, 1, "#1b1a17"], [4, 4, 1, 2, "#1b1a17"], [3, 0, 2, 2, "#b9e43b"]];
