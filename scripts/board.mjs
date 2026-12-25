// The board's still (scripts/board.still.gz, taken by scripts/stills.mjs) → public/board/<theme>-<size>.png,
// in three sizes for every theme, painted the way the board's raster pass paints its cells (RAST in
// lib/engines/circuit.js) without the bloom, which the live board brings along. A visitor loads one.
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { crc32, deflateSync, gunzipSync, gzipSync } from "node:zlib";

const chunk = (type, data) => {
  const out = Buffer.alloc(12 + data.length); out.writeUInt32BE(data.length, 0); out.write(type, 4, "latin1"); data.copy(out, 8);
  out.writeUInt32BE(crc32(out.subarray(4, 8 + data.length)), 8 + data.length); return out;
};

export function boards() {
  const raw = gunzipSync(readFileSync("scripts/board.still.gz")), W = raw.readUInt16LE(0), H = raw.readUInt16LE(2), AW = 1536, AH = 70;
  const font = raw.subarray(4, 4 + AW * AH), at = (n) => raw.subarray(4 + AW * AH + n * W * H, 4 + AW * AH + (n + 1) * W * H), [gi, lv, pa] = [at(0), at(1), at(2)];
  const pal = (c) => (pa[c] >> 3) & 7;
  const colours = [[0, 0]], index = new Map();
  // one picture in three sizes, all cut at its top left corner; a screen larger than its still repeats
  // it, so each ends on whole cells
  const bodies = [["s", 94, 93], ["m", 256, 100], ["l", W, H]].map(([size, cols, rows]) => {
    const w = cols * 6, h = rows * 10, px = Buffer.alloc((w + 1) * h);
    for (let r = 0; r < rows; r++) for (let q = 0; q < cols; q++) {
      const c = r * W + q, key = pal(c) * 256 + lv[c], blk = pa[c] & 7;
      if (!lv[c]) continue;
      if (!index.has(key)) { index.set(key, colours.length); colours.push([pal(c), lv[c]]); }
      const n = index.get(key);
      for (let j = 0; j < 10; j++) for (let i = 0; i < 6; i++) if (font[(blk * 10 + j) * AW + gi[c] * 6 + i]) px[(r * 10 + j) * (w + 1) + 1 + q * 6 + i] = n;
    }
    const ihdr = Buffer.alloc(13); ihdr.writeUInt32BE(w, 0); ihdr.writeUInt32BE(h, 4); ihdr.set([8, 3, 0, 0, 0], 8);
    return [size, chunk("IHDR", ihdr), chunk("IDAT", deflateSync(px, { level: 9, memLevel: 9 }))];
  });
  if (colours.length > 256) throw new Error(`board: ${colours.length} colours`);
  mkdirSync("public/board", { recursive: true });
  // the same cells as data, which the board sets in motion while its own shaders compile (PRE in circuit.js)
  const sizes = [["s", 94, 93], ["m", 256, 100], ["l", W, H]].map(([size, cols, rows]) => {
    const head = Buffer.alloc(4); head.writeUInt16LE(cols, 0); head.writeUInt16LE(rows, 2);
    const cut = (p) => Buffer.concat(Array.from({ length: rows }, (_, r) => p.subarray(r * W, r * W + cols)));
    const z = gzipSync(Buffer.concat([head, cut(gi), cut(lv), cut(pa)]), { level: 9 });
    writeFileSync(`public/board/cells-${size}.gz`, z); return `${size} ${Math.round(z.length / 1024)} KB`;
  });
  const first = JSON.parse(readFileSync("lib/data/themes.json", "utf8"))[0][0];
  let themes = 0;
  for (const [, name, vars] of readFileSync("app/themes.css", "utf8").matchAll(/^(?::root|html\[data-theme=([\w-]+)\])\{(.*)\}$/gm)) {
    const list = (k) => vars.match(new RegExp(`--${k}:([\\d,]+)`))[1].split(",").map((v) => v / 255);
    const board = list("board"), bg = list("bg-rgb"), pal = (i) => board.slice(i * 3, i * 3 + 3), unit = (v) => Math.min(1, Math.max(0, v));
    const plte = Buffer.concat(colours.map(([i, v]) => {
      const k = (v >> 2) / 12, sat = unit((v & 3) / 3 * 1.15), p = pal(i), grey = p[0] * 0.3 + p[1] * 0.59 + p[2] * 0.11, white = unit((k - 0.86) / 0.14);
      return Buffer.from(p.map((ch, n) => {
        const hi = unit((grey + (ch - grey) * 2.2) * 1.15), base = board[n] + (hi - board[n]) * sat, ink = base + (1 - base) * white * 0.8;
        return Math.round((bg[n] + ink * k * 0.9 * (1 - bg[n])) * 255);
      }));
    }));
    for (const [size, ihdr, body] of bodies) writeFileSync(`public/board/${name ?? first}-${size}.png`, Buffer.concat([Buffer.from("89504e470d0a1a0a", "hex"), ihdr, chunk("PLTE", plte), body, chunk("IEND", Buffer.alloc(0))]));
    themes++;
  }
  console.log(`board: cells ${sizes.join(", ")}`);
  console.log(`board: ${themes} themes, ${colours.length} colours, ${bodies.map(([size, , b]) => `${size} ${Math.round(b.length / 1024)} KB`).join(", ")}`);
}
if (process.argv[1]?.endsWith("board.mjs")) boards();
