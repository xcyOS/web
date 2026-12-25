// node scripts/glcheck.mjs [url]
//
// Fails if any WebGL draw on the page raises an error, at rest or while a click ripple plays.
// A refused draw leaves its target untouched, and a software renderer can still show a picture
// built by earlier draws, so the picture alone does not prove the board works: in December 2026
// the cell pass was refused on every real GPU (a sampler pointed at its own framebuffer) and the
// board stayed black, while the software-GL screenshots looked right. Run it against a running
// build (`npm run build && npm start`, default http://localhost:3000/).
//
// Needs Playwright with Chromium, like scripts/firstpaint.mjs.
import { createRequire } from "node:module";

const { chromium } = createRequire(import.meta.url)("playwright");
const url = process.argv[2] || "http://localhost:3000/";
const HOOK = `{const P=self.WebGL2RenderingContext&&WebGL2RenderingContext.prototype;if(P)for(const f of["drawArrays","drawElements","clear"]){const o=P[f];P[f]=function(...a){o.apply(this,a);const e=this.getError();if(e)console.log("GLERR "+f+" 0x"+e.toString(16));};}}`;

const browser = await chromium.launch({ args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader"] });
const errors = [];
for (const dpr of [1, 2]) {
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 800 }, deviceScaleFactor: dpr });
  await ctx.addInitScript(HOOK);
  await ctx.route(/\/_next\/static\/.*\.js/, async (r) => {
    const res = await r.fetch();
    const body = await res.text();
    await r.fulfill({ response: res, body: body.includes("webgl2") ? HOOK + body : body });
  });
  const page = await ctx.newPage();
  const log = (m) => { if (m.text().startsWith("GLERR")) errors.push(`dpr ${dpr}: ${m.text()}`); };
  page.on("console", log);
  page.on("worker", (w) => w.on("console", log));
  await page.goto(url, { waitUntil: "load" });
  await page.waitForTimeout(4000);
  for (const x of [300, 700]) {
    await page.evaluate((x) => dispatchEvent(new PointerEvent("pointerdown", { clientX: x, clientY: 400 })), x);
    await page.waitForTimeout(900);
  }
  await page.waitForTimeout(2500);
  await ctx.close();
}
await browser.close();
const seen = [...new Set(errors)];
if (seen.length) { console.error("glcheck: " + errors.length + " WebGL errors\n" + seen.slice(0, 10).join("\n")); process.exit(1); }
console.log("glcheck: ok, no WebGL errors at rest or during click ripples");
