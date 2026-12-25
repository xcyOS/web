// lib/data/themes.json → app/themes.css. A theme names its background, its ink, five colours and a
// few habits (radius, corner ticks, scanlines, glow, colour fringe, card pattern, lamp shape);
// every other token is mixed from those here, the same way for all of them, and checked: text must
// reach 4.5:1 on the page and on a card. `--check` fails when the stylesheet is not what this writes.
import { readFileSync, writeFileSync } from "node:fs";

const themes = JSON.parse(readFileSync("lib/data/themes.json", "utf8"));
const rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
const hex = (c) => "#" + c.map((v) => Math.round(v).toString(16).padStart(2, "0")).join("");
const mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
const lum = (c) => { const [r, g, b] = c.map((v) => { v /= 255; return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
const ratio = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };
const PATTERN = {
  grid: ["linear-gradient(rgba(var(--ink),.043) 1px,#0000 1px),linear-gradient(90deg,rgba(var(--ink),.043) 1px,#0000 1px)", "24px 24px"],
  dots: ["radial-gradient(rgba(var(--ink),.11) 1px,#0000 1.4px)", "14px 14px"],
  lines: ["linear-gradient(rgba(var(--ink),.045) 1px,#0000 1px)", "8px 8px"],
  diag: ["repeating-linear-gradient(135deg,rgba(var(--ink),.034) 0 1px,#0000 1px 9px)", "auto"],
  none: ["none", "auto"],
};
const FRINGE = [["#0000", "#0000"], ["#ff50463d", "#4696ff3d"], ["#ff3ca06e", "#3cdcff6e"]];

let bad = 0;
const names = new Set(), signals = [];
const blocks = themes.map(([name, , t], i) => {
  if (names.has(name)) throw new Error(`themes: ${name} twice`);
  names.add(name);
  const bg = rgb(t.bg), ink = rgb(t.ink), sig = rgb(t.sig), two = rgb(t.two), alert = rgb(t.alert), ice = rgb(t.ice), vio = rgb(t.vio);
  const on = (k) => mix(bg, ink, k), card = on(0.018), raised = on(0.05);
  const v = {
    bg: t.bg, "bg-rgb": bg.join(), ink: ink.join(),
    fg: hex(on(0.83)), "fg-bright": hex(on(0.94)), mute: hex(on(0.604)), faint: hex(on(0.6)), dim: hex(on(0.133)), term: hex(on(0.75)), code: hex(on(0.79)),
    sel: hex(on(0.165)), bar: hex(on(0.15)), inset: hex(on(0.014)), pop: hex(on(0.026)), ln: hex(on(0.36)),
    mint: t.sig, "mint-hi": hex(mix(sig, ink, 0.3)), "mint-rgb": sig.join(), "amber-rgb": two.join(), "alert-rgb": alert.join(), "ice-rgb": ice.join(), "vio-rgb": vio.join(),
    head: t.head ?? hex(on(0.74)), "still-s": `url(/board/${name}-s.png)`, "still-m": `url(/board/${name}-m.png)`, "still-l": `url(/board/${name}-l.png)`,
    rad: `${t.rad ?? 0}px`, tick: `${t.tick ?? 14}px`, led: t.led ? "50%" : "0", scan: ((t.scan ?? 5) / 255).toFixed(3), glow: t.glow ?? 1,
    ca1: FRINGE[t.fringe ?? 1][0], ca2: FRINGE[t.fringe ?? 1][1], pat: PATTERN[t.pat ?? "grid"][0], "pat-s": PATTERN[t.pat ?? "grid"][1],
    // the board and the cube read their palettes from here: greys follow the ink, accents the theme
    board: [mix(bg, ink, 0.63), sig, ice, two, alert, vio].flat().map(Math.round).join(),
    cube: [on(0.84), on(0.96), sig, two, ice, alert, vio].flat().map(Math.round).join(),
  };
  for (const [k, c] of Object.entries({ fg: rgb(v.fg), mute: rgb(v.mute), faint: rgb(v.faint), signal: sig, second: two, alert, head: rgb(v.head) }))
    for (const [where, b] of [["page", bg], ["card", card], ["raised", raised]]) { const r = ratio(c, b); if (r < 4.5) { bad++; console.error(`themes: ${name}: ${k} on ${where} is ${r.toFixed(2)}:1`); } }
  signals.push([name, sig, bg, two]);
  return `${i ? `html[data-theme=${name}]` : ":root"}{${Object.entries(v).map(([k, x]) => `--${k}:${x}`).join(";")}}`;
});
// two themes that differ in one shade only are one theme
const far = (a, b) => Math.hypot(...a.map((x, i) => x - b[i]));
for (let i = 0; i < signals.length; i++) for (let j = 0; j < i; j++) { const d = far(signals[i][1], signals[j][1]) + far(signals[i][3], signals[j][3]) / 2; if (d < 38) { bad++; console.error(`themes: ${signals[i][0]} and ${signals[j][0]} look the same (${d.toFixed(0)})`); } }
const out = `/* written by scripts/themes.mjs from lib/data/themes.json: edit that, then npm run themes */\n${blocks.join("\n")}\n`;
if (process.argv.includes("--check")) { if (readFileSync("app/themes.css", "utf8") !== out) { bad++; console.error("themes: app/themes.css is stale: npm run themes"); } } else writeFileSync("app/themes.css", out);
console.log(`themes: ${themes.length}, ${Object.keys(blocks[0].split(";")).length} tokens each, ${bad} problems`);
process.exit(bad ? 1 : 0);
