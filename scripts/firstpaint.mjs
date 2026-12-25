// node scripts/firstpaint.mjs [url]
//
// Fails if the page starts empty. The sky and the ASCII art come with the page as CSS and text, and the hero
// cube is drawn by WebGL, whose driver can take seconds over a shader. So, on a screen, a phone and a page
// without the cube:
//   1. with every script held back, the stars, the art and the cube's still are there;
//   2. with the scripts, the cube reports its first finished frame, its still goes, the picture stays.
// Run it against a running build. Needs Playwright with Chromium, like scripts/glcheck.mjs.
import { createRequire } from "node:module";

const { chromium } = createRequire(import.meta.url)("playwright");
const url = process.argv[2] || "http://localhost:3000/";
const browser = await chromium.launch({ args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader"] });
const errors = [];
/** the share of pixels in a clip that are not background; the page's own text does not reach these clips */
const lit = async (page, clip) => {
  const png = (await page.screenshot({ clip })).toString("base64");
  return page.evaluate(async (src) => {
    const im = new Image(); im.src = `data:image/png;base64,${src}`; await im.decode();
    const c = new OffscreenCanvas(im.width, im.height).getContext("2d"); c.drawImage(im, 0, 0);
    const d = c.getImageData(0, 0, im.width, im.height).data; let n = 0;
    for (let i = 0; i < d.length; i += 4) if (d[i] + d[i + 1] + d[i + 2] > 36) n++;
    return n / (d.length / 4);
  }, png);
};
await Promise.all([[1440, 900, "/"], [390, 844, "/"], [1440, 900, "/kernel"]].map(async ([width, height, path]) => {
  for (const engines of [false, true]) {
    const name = `${path} ${width}px ${engines ? "with" : "without"} the engines`;
    const ctx = await browser.newContext({ viewport: { width, height }, bypassCSP: true, reducedMotion: "reduce" });
    if (!engines) await ctx.route(/\/_next\/static\/.*\.js/, (r) => r.abort());
    const page = await ctx.newPage();
    await page.goto(new URL(path, url).href, { waitUntil: "load" });
    if (engines && path === "/") {
      const live = await page.waitForSelector(".slot.live", { timeout: 30000 }).then(() => true, () => false);
      if (!live) { errors.push(`${name}: an engine never reported its first frame`); await ctx.close(); continue; }
      await page.waitForTimeout(900);
      const left = await page.$$eval(".cube-still", (l) => l.filter((e) => getComputedStyle(e).visibility !== "hidden").length);
      if (left) errors.push(`${name}: ${left} still(s) left over the live picture`);
    }
    const stars = await lit(page, { x: 0, y: 100, width: width > 600 ? 200 : width, height: width > 600 ? 700 : 60 });
    if (!stars) errors.push(`${name}: the sky is empty`);
    const art = await page.$$eval(".asc", (l) => l.filter((e) => e.textContent.trim().length > 60).length);
    if (art < (path === "/" ? 1 : 2)) errors.push(`${name}: ASCII art missing, found ${art}`);
    let cube = 1;
    if (path === "/") { cube = await lit(page, { x: width / 2 - 120, y: 160, width: 240, height: 240 }); if (cube < 0.02) errors.push(`${name}: no cube (${(cube * 100).toFixed(2)}% lit)`); }
    console.log(`${name}: sky ${(stars * 100).toFixed(2)}% lit, ${art} drawings${path === "/" ? `, cube ${(cube * 100).toFixed(1)}%` : ""}`);
    await ctx.close();
  }
}));
await browser.close();
if (errors.length) { console.error(errors.map((e) => `firstpaint: ${e}`).join("\n")); process.exit(1); }
console.log("firstpaint: ok, the page is never empty");
