// The two ASCII illustrations (kernel, xcyde). Each is a pure function of a frame number, so the
// server renders frame 0 into the page and the browser carries on from there (components/ascii-art.tsx).
// A frame is two layers of one character grid: `dim` is the drawing, `lit` is what is highlighted
// right now. A cell is only ever in one of the two, so the layers can be stacked.
// Only glyphs Geist Mono has are used (light, heavy and double box drawing, blocks, · ● ○ ›): a glyph
// from a fallback font would have another width and break the grid.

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

export const ARTS = {
  kernel: { cols: K_W, rows: K_H, fps: 9, frame: kernelFrame },
  canvas: { cols: C_W, rows: C_H, fps: 9, frame: canvasFrame },
} satisfies Record<string, Art>;
export type ArtName = keyof typeof ARTS;
