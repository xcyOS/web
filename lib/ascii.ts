// The ASCII illustrations (kernel, xcyde, the sign above the footer, the not-found page, and one emblem a page). Each is a pure function of a frame number, so the
// server renders frame 0 into the page and the browser carries on from there (components/ascii-art.tsx).
// A frame is two layers of one character grid: `dim` is the drawing, `lit` is what is highlighted
// right now. A cell is only ever in one of the two, so the layers can be stacked.
// Only glyphs Geist Mono has are used (light, heavy and double box drawing, blocks, · ● ○ ›): a glyph
// from a fallback font would have another width and break the grid.

import { COMMANDS } from "@/lib/data/commands";
import { PIXELS } from "@/lib/icons";

type Frame = { dim: string; lit: string };
type Art = { cols: number; rows: number; fps: number; frame: (t: number) => Frame };

class Grid {
  private d: string[][];
  private l: string[][];
  readonly w: number;
  readonly h: number;
  constructor(w: number, h: number) {
    this.w = w;
    this.h = h;
    this.d = Array.from({ length: h }, () => Array<string>(w).fill(" "));
    this.l = Array.from({ length: h }, () => Array<string>(w).fill(" "));
  }
  /** write a string; the other layer gives the cell up */
  put(x: number, y: number, s: string, lit = false) {
    if (y < 0 || y >= this.h) return;
    let i = x;
    for (const ch of s) {
      if (i >= 0 && i < this.w) {
        (lit ? this.l : this.d)[y][i] = ch;
        (lit ? this.d : this.l)[y][i] = " ";
      }
      i++;
    }
  }
  /** blank both layers, so one grid serves every frame of a drawing */
  clear() {
    for (const r of this.d) r.fill(" ");
    for (const r of this.l) r.fill(" ");
    return this;
  }
  at(x: number, y: number) {
    return this.d[y]?.[x] ?? " ";
  }
  /** move what the dim layer has at a cell into the lit layer */
  light(x: number, y: number) {
    if (y < 0 || y >= this.h || x < 0 || x >= this.w) return;
    const ch = this.d[y][x];
    if (ch !== " ") this.put(x, y, ch, true);
  }
  box(x: number, y: number, w: number, h: number, title = "", lit = false, set = "┌─┐│└┘") {
    const [tl, hz, tr, vt, bl, br] = [...set];
    this.put(x, y, tl + hz.repeat(w - 2) + tr, lit);
    for (let r = 1; r < h - 1; r++) {
      this.put(x, y + r, vt, lit);
      this.put(x + w - 1, y + r, vt, lit);
    }
    this.put(x, y + h - 1, bl + hz.repeat(w - 2) + br, lit);
    if (title) this.put(x + 2, y, ` ${title} `, lit);
  }
  out(): Frame {
    const join = (g: string[][]) => g.map((r) => r.join("")).join("\n");
    return { dim: join(this.d), lit: join(this.l) };
  }
}

/* ------------------------------------------------------------------------------------------------
   kernel: the package as a chip. Left, the layers the build stacks (bottom to top, as in
   docs/xcyos/KERNEL.md of xcyOS); right, sixteen cores. The sync runs through the layers again and
   again; the core load is decoration, not a measurement.
   ------------------------------------------------------------------------------------------------ */

const K_W = 66, K_H = 21;
/** bottom to top */
const K_LAYERS = ["linux 7.3.10 stable", "cachyos-7.3.10-1 base", "bore + dkms-clang", "5 reviewed patches", "void 7.3 dotconfig", "xcyos-tweaks.cfg", "clang thinlto -O3"];
const K_STAGES = ["resolve", "fetch", "stage", "gate", "build"];
/** which stage of the sync a number of finished layers belongs to */
const K_STAGE_OF = [0, 1, 2, 2, 3, 4, 4, 4];
const K_PINS: (readonly [number, number, string])[] = (() => {
  const p: [number, number, string][] = [];
  for (let x = 6; x <= 60; x += 3) p.push([x, 0, "│"]);
  for (let y = 3; y <= 17; y += 2) p.push([64, y, "──"]);
  for (let x = 60; x >= 6; x -= 3) p.push([x, K_H - 1, "│"]);
  for (let y = 17; y >= 3; y -= 2) p.push([0, y, "──"]);
  return p;
})();

const kGrid = new Grid(K_W, K_H);
function kernelFrame(t: number): Frame {
  const g = kGrid.clear();
  // package outline and pins
  g.box(2, 1, 62, K_H - 2);
  for (const [x, y, s] of K_PINS) {
    g.put(x, y, s);
    if (y === 0) g.put(x, 1, "┴");
    else if (y === K_H - 1) g.put(x, K_H - 2, "┬");
    else if (x === 0) g.put(2, y, "┤");
    else g.put(63, y, "├");
  }
  for (let k = 0; k < 3; k++) {
    const [x, y, s] = K_PINS[(t + k) % K_PINS.length];
    g.put(x, y, s, true);
  }
  g.put(5, 2, "LINUX-XCYOS 7.3.10_4", true);
  g.put(60 - 17, 2, "x86_64 · 2 flavors");

  // layers: one more is done every 8 frames, then the finished stack rests
  const p = t % 104, built = Math.min(K_LAYERS.length, Math.floor(p / 8));
  g.box(4, 4, 33, 9, "layers");
  K_LAYERS.forEach((name, i) => {
    const y = 11 - i, done = i < built, now = i === built;
    const mark = done ? "●" : now && p % 2 === 0 ? "●" : "○";
    g.put(6, y, `${String(i).padStart(2, "0")} ${name.padEnd(22)} ${mark}`, done || now);
  });
  g.put(5, 13, "sync");
  let sx = 11;
  K_STAGES.forEach((s, i) => {
    g.put(sx, 13, s, built < K_LAYERS.length ? K_STAGE_OF[built] === i : true);
    sx += s.length;
    if (i < K_STAGES.length - 1) { g.put(sx, 13, " › "); sx += 3; }
  });

  // cores
  g.box(39, 4, 23, 9, "cores");
  const tc = t - (t % 3);   // the load changes every third frame, so the dim layer mostly rests
  for (let i = 0; i < 16; i++) {
    const v = 0.5 + 0.5 * Math.sin(tc * 0.23 + i * 1.7) * Math.cos(tc * 0.11 + i * 0.9);
    const ch = " ░▒▓█"[Math.min(4, Math.floor(v * 5))];
    g.put(41 + (i % 4) * 5, 5 + Math.floor(i / 4) * 2, ch + ch + String(i).padStart(2, "0"), v > 0.66);
  }

  // what the kernel is set to
  g.put(5, 15, "sched   bore by default · sched_ext on request");
  g.put(5, 16, "tick    " + "┃···".repeat(6) + "  1000 hz · off when idle");
  for (let k = 0; k < 6; k++) if ((k + 6 - (Math.floor(t / 2) % 6)) % 6 === 0) g.light(13 + k * 4, 16);
  g.put(5, 17, "memory  mglru · zram zstd · thp madvise");
  g.put(5, 18, "i/o     adios · net bbr + cake · wine ntsync");
  return g.out();
}

/* ------------------------------------------------------------------------------------------------
   xcyde: xcywm's canvas seen from above. Windows sit where they were put, snapped neighbours
   form clusters, and the display is a camera that travels between four bookmarks. The camera frame
   carries what xcysh draws: bookmarks and its name on the bar, the dock below.
   ------------------------------------------------------------------------------------------------ */

const C_W = 66, C_H = 21;
const C_WINDOWS: (readonly [number, number, number, number, string])[] = [
  [3, 2, 15, 6, "kitty"], [18, 2, 17, 8, "editor"],
  [42, 1, 21, 8, "browser"],
  [8, 12, 16, 6, "files"], [24, 12, 13, 5, "mpv"],
  [46, 12, 16, 6, "monitor"],
];
const C_CAM_W = 35, C_CAM_H = 10;
/** camera positions, top left corner */
const C_MARKS: (readonly [number, number])[] = [[1, 0], [30, 0], [30, 10], [3, 10]];
const C_MOVE = 26, C_STAY = 20;

const cGrid = new Grid(C_W, C_H);
function canvasFrame(t: number): Frame {
  const g = cGrid.clear();
  for (let y = 0; y < C_H - 1; y += 2) for (let x = 1; x < C_W; x += 4) g.put(x, y, "·");
  for (const [x, y, w, h, title] of C_WINDOWS) {
    for (let r = 1; r < h - 1; r++) g.put(x + 1, y + r, " ".repeat(w - 2));
    g.box(x, y, w, h, title);
  }

  // where the camera is: rest on a bookmark, then glide to the next
  const seg = C_MOVE + C_STAY, n = Math.floor(t / seg) % C_MARKS.length, f = t % seg;
  const a = C_MARKS[n], b = C_MARKS[(n + 1) % C_MARKS.length];
  const u = f < C_STAY ? 0 : (f - C_STAY) / C_MOVE, e = u * u * (3 - 2 * u);
  const cx = Math.round(a[0] + (b[0] - a[0]) * e), cy = Math.round(a[1] + (b[1] - a[1]) * e);
  const mark = u > 0.5 ? (n + 1) % C_MARKS.length : n;

  for (let y = cy + 1; y < cy + C_CAM_H - 1; y++) for (let x = cx + 1; x < cx + C_CAM_W - 1; x++) if (g.at(x, y) !== "·") g.light(x, y);
  g.box(cx, cy, C_CAM_W, C_CAM_H, "", true, "┏━┓┃┗┛");
  g.put(cx + 2, cy, ` ${C_MARKS.map((_, i) => (i === mark ? "●" : "○")).join("")} `, true);
  g.put(cx + 13, cy, " XCYDE ", true);
  g.put(cx + C_CAM_W - 8, cy, " ▂▄▆ ", true);
  g.put(cx + 12, cy + C_CAM_H - 1, " ● ● ● ○ ○ ", true);

  const sign = (v: number) => (v < 0 ? "-" : "+") + String(Math.abs(v)).padStart(3, "0");
  g.put(1, C_H - 1, `xcywm · canvas: no edges · camera x${sign((cx - 1) * 30)} y${sign(cy * 40)} ·`);
  g.put(1 + 50, C_H - 1, `bookmark ${mark + 1} of 4`, true);
  return g.out();
}

/* ------------------------------------------------------------------------------------------------
   sign: the name standing on the waterline, "Void underneath" drawn. A glint crosses the letters,
   the reflection ripples and thins out with depth, and the prompt below types real commands.
   ------------------------------------------------------------------------------------------------ */

const S_W = 92, S_H = 18;
/** one mark is two cells wide, which makes it nearly square; every letter stands on the last row but y,
    whose tail (the rows after it) hangs into the water */
const S_CAP = 7;
const S_LETTERS: readonly (readonly string[])[] = [
  ["", "", "##...##", ".##.##.", "..###..", ".##.##.", "##...##"],
  ["", "", ".######", "##.....", "##.....", "##.....", ".######"],
  ["", "", "##...##", "##...##", "##...##", ".######", ".....##", "....##.", "####..."],
  [".######.", "##....##", "##....##", "##....##", "##....##", "##....##", ".######."],
  [".######.", "##......", "##......", ".######.", "......##", "......##", ".######."],
];
/** the letters the name ends with are the quiet ones, as in the top bar */
const S_OWN = 3;
type Mark = readonly [x: number, y: number, own: boolean];
const S_MARKS: readonly Mark[] = (() => {
  const out: Mark[] = [];
  let x = 4;
  S_LETTERS.forEach((rows, i) => {
    rows.forEach((r, y) => [...r].forEach((c, k) => { if (c === "#") for (const d of [0, 1]) out.push([x + k * 2 + d, y, i < S_OWN]); }));
    x += (Math.max(...rows.map((r) => r.length)) + 2) * 2;
  });
  return out;
})();
const S_SOLID = new Set(S_MARKS.map(([x, y]) => y * S_W + x));
const S_TOP = 1, S_WATER = S_TOP + S_CAP, S_DEEP = 7;
const S_SAYS = COMMANDS.filter(([c]) => ["update", "rollback", "doctor", "boot timeline", "gpu plan", "firewall"].includes(c));
/** frames a command stays once typed */
const S_REST = 40;
const S_SPANS = S_SAYS.map(([c]) => c.length + S_REST), S_ROUND = S_SPANS.reduce((a, b) => a + b, 0);

const sGrid = new Grid(S_W, S_H);
function signFrame(t: number): Frame {
  const g = sGrid.clear();
  // the water moves every third frame: slow is what makes it water, and its rows mostly rest
  const w = Math.floor(t / 3);
  for (let d = 0; d < S_DEEP; d++) {
    const y = S_WATER + d, from = S_CAP - 1 - d, shift = Math.round(Math.sin(d * 1.3 + w * 0.45) * (0.4 + d * 0.32));
    for (let x = 0; x < S_W; x++) {
      const hit = S_SOLID.has(from * S_W + x - shift);
      const swell = Math.sin(x * 0.21 - w * 0.3 + d * 1.9) + Math.sin(x * 0.083 + w * 0.17 - d);
      if (hit) g.put(x, y, d < 2 ? "▒" : d < 4 ? (swell > 0.9 ? "·" : "░") : swell > -0.2 ? "·" : " ");
      else if (d === 0) g.put(x, y, swell > 1.1 ? "━" : "─");
      else if (swell > 1.72) g.put(x, y, "─");
    }
  }
  // the glint leans with the letters' height and is off the sign for a while after each pass
  const at = (t * 2 + 24) % 240;
  for (const [x, y, own] of S_MARKS) {
    const off = Math.abs(x - (S_CAP - y) * 2 - at + 14);
    if (off < 5) g.put(x, S_TOP + y, "█", true);
    else g.put(x, S_TOP + y, off < 8 ? "█" : own ? "▓" : "▒");
  }
  // the prompt starts with a command typed out, so the still page of reduced motion says something
  let f = (t + S_SPANS[0] - S_REST) % S_ROUND, n = 0;
  while (f >= S_SPANS[n]) f -= S_SPANS[n++];
  const [cmd, what] = S_SAYS[n], typed = cmd.slice(0, f), done = f >= cmd.length;
  g.put(4, S_H - 1, "$ xcy ");
  g.put(10, S_H - 1, typed, true);
  if (done) g.put(12 + cmd.length, S_H - 1, `# ${what}`);
  else g.put(10 + typed.length, S_H - 1, "█", true);
  return g.out();
}

/* ------------------------------------------------------------------------------------------------
   hole: nothing is mounted here. A black hole seen from just above its disc: the near side of the
   disc crosses the shadow, the light of the far side is bent over it, and dust spirals in.
   ------------------------------------------------------------------------------------------------ */

const H_W = 72, H_H = 23, H_CX = 35.5, H_CY = 11;
/** a cell is about half as wide as it is high */
const H_ASPECT = 0.48;
const H_SHADOW = 4.6, H_IN = 6.2, H_OUT = 16.5, H_TILT = 0.24;
const H_RAMP = " ·░▒▓█";
/** a small fixed offset per cell keeps the bands of the ramp from showing as rings */
const H_GRAIN = [0, 0.5, 0.75, 0.25];
const H_DUST = 18, H_FALL = 130;

const hGrid = new Grid(H_W, H_H);
function holeFrame(t: number): Frame {
  const g = hGrid.clear();
  // dust: each grain falls from the rim of the drawing and turns faster the closer it gets
  for (let i = 0; i < H_DUST; i++) {
    const age = ((t + i * 47) % H_FALL) / H_FALL, r = H_IN + (1 - age * age) * (11 + (i * 7) % 6), a = i * 2.4 + 9 / Math.sqrt(r) * (1 + age * 2);
    g.put(Math.round(H_CX + (Math.cos(a) * r) / H_ASPECT), Math.round(H_CY + Math.sin(a) * r * 0.62), i % 5 ? "·" : "+");
  }
  for (let y = 0; y < H_H; y++) for (let x = 0; x < H_W; x++) {
    const px = (x - H_CX) * H_ASPECT, py = y - H_CY, sky = Math.hypot(px, py), flat = Math.hypot(px, py / H_TILT);
    const glow = (r: number, a: number) => 0.62 + 0.24 * Math.sin(3 * a + 5 * Math.log(r) - t * 0.42) + 0.14 * Math.sin(5 * a - 7 * Math.log(r) - t * 0.31);
    let v = 0;
    // the ring of bent light around the shadow
    if (sky >= H_SHADOW && sky < H_SHADOW + 2.6) v = (1.12 - (sky - H_SHADOW) * 0.36) * glow(sky, Math.atan2(py, px));
    // the disc itself; its far half is hidden behind the shadow
    if (flat >= H_IN && flat < H_OUT && (py >= 0 || sky >= H_SHADOW)) v = Math.max(v, (1.25 - ((flat - H_IN) / (H_OUT - H_IN)) * 1.05) * glow(flat, Math.atan2(py / H_TILT, px)));
    if (sky < H_SHADOW && !v) { g.put(x, y, " "); continue; }
    // the side that turns towards us is brighter
    v *= 1 - 0.32 * (px / H_OUT);
    const k = Math.min(5, Math.floor(v * 5 + H_GRAIN[(y & 1) * 2 + (x & 1)]));
    if (k > 0) g.put(x, y, H_RAMP[k], k === 5);
  }
  return g.out();
}

/* ------------------------------------------------------------------------------------------------
   emblem: the menu icon of a page, read line by line. The beam lights a row, the rows it has left
   cool down through the shades, then the picture rests; dust drifts past around it.
   ------------------------------------------------------------------------------------------------ */

const E_W = 32, E_H = 15, E_X = 5, E_Y = 2;
const E_ROUND = 96, E_PACE = 2;
const E_DUST: readonly (readonly [x: number, y: number, pace: number, glyph: string])[] = [[2, 1, 11, "·"], [27, 0, 17, "+"], [14, 14, 13, "·"], [30, 6, 9, "·"], [0, 9, 19, "+"], [21, 13, 23, "·"], [9, 0, 15, "·"]];
const eGrid = new Grid(E_W, E_H);
const emblem = (px: readonly string[]) => (t: number): Frame => {
  const g = eGrid.clear();
  for (const [x, y, pace, glyph] of E_DUST) g.put((x + Math.floor(t / pace)) % E_W, y, glyph);
  const beam = Math.floor(((t + 12) % E_ROUND) / E_PACE);
  px.forEach((row, y) => [...row].forEach((c, x) => {
    if (c !== "#") return;
    const since = beam - y;
    g.put(E_X + x * 2, E_Y + y, since < 0 || since > 7 ? "▓▓" : since > 4 ? "▒▒" : "██", since === 0 || since === 1);
  }));
  return g.out();
};

const ARTS = {
  kernel: { cols: K_W, rows: K_H, fps: 9, frame: kernelFrame },
  canvas: { cols: C_W, rows: C_H, fps: 9, frame: canvasFrame },
  sign: { cols: S_W, rows: S_H, fps: 12, frame: signFrame },
  hole: { cols: H_W, rows: H_H, fps: 9, frame: holeFrame },
} satisfies Record<string, Art>;
/** a drawing by its name, or the emblem of a page by its path */
export type ArtName = keyof typeof ARTS | `/${string}`;
const emblems = new Map<string, Art>();
export function artOf(name: ArtName): Art {
  if (!name.startsWith("/")) return ARTS[name as keyof typeof ARTS];
  let a = emblems.get(name);
  if (!a) emblems.set(name, a = { cols: E_W, rows: E_H, fps: 9, frame: emblem(PIXELS[name]) });
  return a;
}
