// node scripts/heights.mjs [url]
//
// Measures the long static blocks of the page and rewrites the table of reserved heights at the
// end of app/globals.css (the lines that start with `.mani{--cvh:`). Those blocks are
// content-visibility: auto, so the browser skips them until they come near the viewport and needs
// to know how tall they will be. Run it after a change to the text or layout of a section, against
// a running build (`npm run build && npm start`, default http://localhost:3000/).
//
// Needs Playwright with Chromium. It is not a dependency of the site: install it wherever Node can
// resolve it (for example `npm i -g playwright`, with NODE_PATH pointing at the global modules).
import { readFileSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";

const { chromium } = createRequire(import.meta.url)("playwright");
const url = process.argv[2] || "http://localhost:3000/";
const file = new URL("../app/globals.css", import.meta.url);

// the blocks, and the five layouts of the page: one width inside each, with the rule that selects it
const BLOCKS = [".mani", "#ecosystem+.tune", "#stackgrid", "#kernel+.tune", "#tuning+.tune", ".verify", ".lineage", "#road", ".faq"];
const LAYOUTS = [
  [1440, ""],
  [1000, "@media (max-width:1040px)"],
  [800, "@media (max-width:927px)"],
  [600, "@media (max-width:720px)"],
  [390, "@media (max-width:480px)"],
];

const browser = await chromium.launch();
const table = BLOCKS.map(() => []);
for (const [width] of LAYOUTS) {
  const page = await browser.newPage({ viewport: { width, height: 900 } });
  await page.goto(url, { waitUntil: "networkidle" });
  await page.waitForTimeout(2000);
  const heights = await page.evaluate((blocks) => {
    const els = blocks.map((s) => document.querySelector(s));
    for (const e of els) e.style.contentVisibility = "visible";
    return els.map((e) => {
      const cs = getComputedStyle(e);
      const frame = ["paddingTop", "paddingBottom", "borderTopWidth", "borderBottomWidth"].reduce((n, k) => n + parseFloat(cs[k]), 0);
      return Math.round(e.getBoundingClientRect().height - frame);
    });
  }, BLOCKS);
  heights.forEach((h, i) => table[i].push(h));
  await page.close();
}
await browser.close();

// a layout only lists the blocks whose height differs from the wider layout before it
const line = (k) => {
  const rules = BLOCKS.map((s, i) => (k === 0 || table[i][k] !== table[i][k - 1] ? `${s}{--cvh:${table[i][k]}px}` : "")).join("");
  return k ? `${LAYOUTS[k][1]}{${rules}}` : rules;
};
const lines = LAYOUTS.map((_, k) => line(k));
const css = readFileSync(file, "utf8").split("\n");
const at = css.findIndex((l) => l.startsWith(".mani{--cvh:"));
if (at < 0) throw new Error("the height table was not found in app/globals.css");
const before = css.slice(at, at + LAYOUTS.length).join("\n");
css.splice(at, LAYOUTS.length, ...lines);
writeFileSync(file, css.join("\n"));
console.log(before === lines.join("\n") ? "heights unchanged" : "heights rewritten");
BLOCKS.forEach((s, i) => console.log(s.padEnd(18), table[i].join(" ")));
