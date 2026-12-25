// node scripts/firstpaint.mjs [url]
//
// Fails if the page starts empty. The board and the hero cube are drawn by WebGL, and a driver can take
// seconds over their shaders: until December 2026 the background was plain black for that long. So, on
// a screen, a phone and a page without the cube:
//   1. with the engines' code held back, the stills and the ASCII art are there and light up the background and the hero;
//   2. with it, both engines report their first finished frame, the stills go, the picture stays;
//   3. with the board's long shaders never done, the background still goes live and moves. Direct3D took
//      10 s over them on a fast Windows PC, and the page stood still for all of it (December 2026).
// It also reads the board's shaders for what made them slow there: a second render target (compiled again
// at the first draw, on the GPU process's own thread) and loops whose count the compiler can see and unroll.
// Run it against a running build. Needs Playwright with Chromium, like scripts/glcheck.mjs.
import { readFileSync } from "node:fs";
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
    const slots = path === "/" ? 2 : 1;
    if (engines) {
      const live = await page.waitForFunction((n) => document.querySelectorAll(".slot.live").length >= n, slots, { timeout: 30000 }).then(() => true, () => false);
      if (!live) { errors.push(`${name}: an engine never reported its first frame`); await ctx.close(); continue; }
      await page.waitForTimeout(900);
      const left = await page.$$eval(".bg-still,.cube-still", (l) => l.filter((e) => getComputedStyle(e).visibility !== "hidden").length);
      if (left) errors.push(`${name}: ${left} still(s) left over the live picture`);
    }
    const board = await lit(page, width > 600 ? { x: 0, y: 100, width: 240, height: 700 } : { x: 0, y: 64, width, height: 60 });
    if (board < 0.004) errors.push(`${name}: the background is empty (${(board * 100).toFixed(2)}% lit)`);
    const art = await page.$$eval(".asc", (l) => l.filter((e) => e.textContent.trim().length > 60).length);
    if (art < (path === "/" ? 1 : 2)) errors.push(`${name}: ASCII art missing, found ${art}`);
    let cube = 1;
    if (path === "/") { cube = await lit(page, { x: width / 2 - 120, y: 160, width: 240, height: 240 }); if (cube < 0.02) errors.push(`${name}: no cube (${(cube * 100).toFixed(2)}% lit)`); }
    console.log(`${name}: background ${(board * 100).toFixed(1)}% lit${path === "/" ? `, cube ${(cube * 100).toFixed(1)}%` : ""}`);
    await ctx.close();
  }
}));
{
  const src = readFileSync(new URL("../lib/engines/circuit.js", import.meta.url), "utf8");
  const names = [...src.matchAll(/^ {2}const ([A-Z]+) = (?:LIB \+ )?`([^`]*)`;/gm)].filter(([, n, b]) => n !== "LIB" && b.includes("void main"));
  if (names.length < 8) errors.push(`shaders: found only ${names.map((n) => n[1])}`);
  if (/layout\(location = 1\) out|drawBuffers/.test(src)) errors.push("shaders: a program of the board writes more than one target");
  for (const [line] of src.slice(src.indexOf("const LIB"), src.indexOf("function make(")).matchAll(/for \(int [^)]*\)/g)) if (/<=? *\d+;/.test(line)) errors.push(`shaders: "${line}" can be unrolled, multiply its count by uK`);

  // the long programs are the ones that read the string table or carry the faults: they never complete here
  const HOLD = `{const P=self.WebGL2RenderingContext&&WebGL2RenderingContext.prototype;if(P){const long=new WeakSet,S=P.shaderSource,A=P.attachShader,Q=P.getProgramParameter,sh=new WeakSet;
    P.shaderSource=function(o,s){if(s.length>20000&&!/uCT - uClk/.test(s.slice(s.indexOf("void main"))))sh.add(o);return S.call(this,o,s)};
    P.attachShader=function(p,o){if(sh.has(o))long.add(p);return A.call(this,p,o)};
    P.getProgramParameter=function(p,k){return k===0x91B1&&long.has(p)?false:Q.call(this,p,k)}}}`;
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, bypassCSP: true });
  await ctx.route(/\/_next\/static\/.*\.js/, async (r) => { const res = await r.fetch(), body = await res.text(); await r.fulfill({ response: res, body: body.includes("webgl2") ? HOLD + body : body }); });
  const page = await ctx.newPage(), clip = { x: 0, y: 100, width: 200, height: 700 }, t0 = Date.now();
  await page.goto(new URL("/kernel", url).href, { waitUntil: "load" });
  if (!await page.waitForSelector(".slot.live", { timeout: 15000 }).then(() => true, () => false)) errors.push("long shaders held back: the background never started");
  else {
    const ms = Date.now() - t0; await page.waitForTimeout(1500);
    const a = await page.screenshot({ clip });
    let moves = false;                                                       // software GL may need seconds for a frame
    for (let i = 0; i < 12 && !moves; i++) { await page.waitForTimeout(500); moves = !a.equals(await page.screenshot({ clip })); }
    if (!moves) errors.push("long shaders held back: the background does not move");
    console.log(`/kernel with the long shaders held back: live after ${ms} ms, ${moves ? "moving" : "still"}`);
  }
}
await browser.close();
if (errors.length) { console.error(errors.map((e) => `firstpaint: ${e}`).join("\n")); process.exit(1); }
console.log("firstpaint: ok, the page is never empty");
