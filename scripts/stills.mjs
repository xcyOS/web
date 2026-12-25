// node scripts/stills.mjs [url]
//
// Takes the stills the page shows until its two WebGL engines have drawn their first frame, from a
// running build (`npm run build && npm start`, default http://localhost:3000/):
//   scripts/board.still.gz     the board's cells of frame 0 and its glyph atlas, without colours
//                              (scripts/board.mjs paints them once for every theme)
//   lib/data/cube-still.json   the cube as text, one <i> per run of a colour
// Run it again after a change to either engine's picture. Needs Playwright, like scripts/glcheck.mjs.
import { writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { gzipSync } from "node:zlib";

const { chromium } = createRequire(import.meta.url)("playwright");
const url = process.argv[2] || "http://localhost:3000/";
// the board: the cells of the first frame that reaches the screen, with the moving still held back,
// and the 1536 x 70 atlas as uploaded.
// the cube: the character grid as uploaded, in its first frame
const HOOK = `{const P=self.WebGL2RenderingContext&&WebGL2RenderingContext.prototype;if(P){
  const say=(k,w,h,b)=>{let s="";for(let i=0;i<b.length;i+=8192)s+=String.fromCharCode(...b.subarray(i,i+8192));console.log("STILL "+k+" "+w+" "+h+" "+btoa(s))};
  let font=false,cells=false,cube=false;
  const T=P.texImage2D;P.texImage2D=function(...a){if(!font&&a[3]===1536&&a[4]===70){font=true;say("font",a[3],a[4],a[8])}return T.apply(this,a)};
  const S=P.texSubImage2D;P.texSubImage2D=function(...a){if(!cube){cube=true;say("cube",a[4],a[5],a[8].slice())}return S.apply(this,a)};
  const D=P.drawArrays;P.drawArrays=function(...a){if(!cells&&!this.getParameter(this.DRAW_FRAMEBUFFER_BINDING)){this.activeTexture(this.TEXTURE0);const x=this.getParameter(this.TEXTURE_BINDING_2D);
    if(x){cells=true;const f=this.createFramebuffer();this.bindFramebuffer(this.FRAMEBUFFER,f);this.framebufferTexture2D(this.FRAMEBUFFER,this.COLOR_ATTACHMENT0,this.TEXTURE_2D,x,0);const h=Math.ceil(this.canvas.height/10)+1,c=Math.ceil(this.canvas.width/6)+1,b=new Uint8Array(c*h*4);this.readPixels(0,0,c,h,this.RGBA,this.UNSIGNED_BYTE,b);this.bindFramebuffer(this.FRAMEBUFFER,null);say("cells",c,h,b)}}D.apply(this,a)};
}}`;
const browser = await chromium.launch({ args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader"] });
const got = {};
// the board on a large screen, the cube in the column's usual width
await Promise.all([[2555, 1435, ["font", "cells"]], [1440, 900, ["cube"]]].map(async ([width, height, want]) => {
const ctx = await browser.newContext({ viewport: { width, height }, bypassCSP: true });
await ctx.route(/\/_next\/static\/.*\.js/, async (r) => {
  const res = await r.fetch(), body = await res.text();
  await r.fulfill({ response: res, body: body.includes("webgl2") ? HOOK + body : body });
});
await ctx.route(/\/board\/.*\.gz/, (r) => r.abort());
const page = await ctx.newPage();
const log = (m) => { const [tag, kind, w, h, data] = m.text().split(" "); if (tag === "STILL" && want.includes(kind)) got[kind] = { w: +w, h: +h, data: Buffer.from(data, "base64") }; };
page.on("console", log);
page.on("worker", (w) => w.on("console", log));
await page.goto(url);
for (let i = 0; i < 240 && !want.every((k) => got[k]); i++) await page.waitForTimeout(250);
}));
await browser.close();
if (!(got.font && got.cells && got.cube)) { console.error(`stills: only got ${Object.keys(got)}`); process.exit(1); }

const { cells, font, cube } = got;
// brightness and saturation in 12 and 4 steps: the board is painted with an indexed palette
const q = (v, n) => Math.round((v / 255) * n);
const plane = (f) => Uint8Array.from({ length: cells.w * cells.h }, (_, i) => f(...cells.data.subarray(i * 4, i * 4 + 4)));
const blank = (gi, k, a) => q(k, 12) === 0 || (gi === 0 && (a & 7) < 2);
const planes = [plane((gi, k, s, a) => (blank(gi, k, a) ? 0 : gi)), plane((gi, k, s, a) => (blank(gi, k, a) ? 0 : (q(k, 12) << 2) | Math.min(3, q(s, 3)))), plane((gi, k, s, a) => (blank(gi, k, a) ? 0 : a))];
const head = Buffer.alloc(4); head.writeUInt16LE(cells.w, 0); head.writeUInt16LE(cells.h, 2);
const packed = gzipSync(Buffer.concat([head, Buffer.from(font.data.map((v) => (v ? 1 : 0))), ...planes]), { level: 9 });
writeFileSync("scripts/board.still.gz", packed);

const { HERO_GLY } = await import("../lib/engines/hero-glyphs.ts");
const GLY = [...HERO_GLY], half = 27, mid = Math.floor(cube.w / 2), rows = [];
for (let j = 1; j < cube.h; j++) {                                  // row 0 is the readout
  let out = "", run = "";
  for (let i = mid - half; i <= mid + half; i++) {
    const o = (j * cube.w + i) * 4, g = cube.data[o], c = g ? `${cube.data[o + 2]}${Math.min(3, Math.floor(cube.data[o + 1] / 64))}` : "";
    if (g && c !== run) { if (run) out += "</i>"; out += `<i class=q${c}>`; run = c; }
    out += g ? GLY[g] : " ";
  }
  rows.push(out.trimEnd() + (run ? "</i>" : ""));
}
writeFileSync("lib/data/cube-still.json", JSON.stringify(rows.join("\n")) + "\n");
console.log(`stills: board ${cells.w} x ${cells.h} cells, ${packed.length} bytes; cube ${rows.length} rows, ${rows.join("\n").length} bytes`);
