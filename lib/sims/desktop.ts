// 02 / desktop: six windows on xcywm's canvas (camera, maximized cluster, zoom to fit). Windows move by transform
// only (compositor); a size is set once per slot and never animated. React renders the windows,
// this module only places them.
import { RM, onResize, whenVisible } from "../dom";
import { APPS, WM_TAG, type WmMode } from "./desktop-data";

/** where each window lives on the canvas, in window units: two snapped clusters of three */
const SPOTS: readonly (readonly [number, number])[] = [[0, 0], [1, 0], [0, 1], [2.4, 0.2], [3.4, 0.2], [2.4, 1.2]];

interface DesktopParts {
  frame: HTMLElement; strip: HTMLElement; mini: HTMLElement;
  tag: HTMLElement; ws: HTMLElement; title: HTMLElement; clock: HTMLElement;
}

export function startDesktop({ frame, strip, mini, tag, ws, title, clock }: DesktopParts) {
  const wins = [...strip.children] as HTMLElement[], dots = [...mini.children] as HTMLElement[];
  let mode: WmMode = "canvas", focus = 0, timer = 0, running = false, wsNow = "";
  const place = (w: HTMLElement, l: number, t: number, wd?: number, ht?: number) => {
    w.style.transform = `translate3d(${l.toFixed(1)}px,${t.toFixed(1)}px,0)`;
    if (wd && ht) { w.style.width = wd.toFixed(1) + "px"; w.style.height = ht.toFixed(1) + "px"; }
  };
  const put = (el: HTMLElement, v: string) => { if (el.textContent !== v) el.textContent = v; };   // unchanged text is not rewritten
  let W = 0, H = 0;
  const measure = () => { W = strip.clientWidth; H = strip.clientHeight; };
  function layout() {
    const gap = 10;
    if (!W) measure();
    const cw = W * 0.44, ch = H * 0.47, ux = cw + gap, uy = ch + gap;
    const cluster = focus < 3 ? 0 : 1;
    if (mode === "canvas") {
      // the canvas: windows keep their size and place, the camera centres the focused one and
      // its snapped neighbours stay in view at the edges
      const [fx, fy] = SPOTS[focus], camX = fx * ux + cw / 2 - W / 2, camY = fy * uy + ch / 2 - H / 2;
      wins.forEach((w, i) => place(w, SPOTS[i][0] * ux - camX, SPOTS[i][1] * uy - camY, cw, ch));
    } else if (mode === "cluster") {
      // maximize a snapped cluster: it fills the screen as one, the other cluster waits off screen
      const r = [[0, 0, 0.5, 1], [0.5, 0, 0.5, 0.5], [0.5, 0.5, 0.5, 0.5]];
      wins.forEach((w, i) => {
        if ((i < 3 ? 0 : 1) !== cluster) return place(w, (i < 3 ? -1 : 1) * (W + 40), 0);
        const [a, b, c, dd] = r[i % 3];
        place(w, 14 + a * (W - 28) + (a ? gap / 2 : 0), b * H + (b ? gap / 2 : 0), c * (W - 28) - (a ? gap / 2 : gap / 2), dd * H - (dd < 1 ? gap / 2 : 0));
      });
    } else {
      // zoom to fit: the whole canvas scaled into the screen, every window where it lives
      const bw = 3.4 * ux + cw, bh = 1.2 * uy + ch, k = Math.min((W - 28) / bw, (H - 12) / bh);
      const ox = (W - bw * k) / 2, oy = (H - bh * k) / 2;
      wins.forEach((w, i) => place(w, ox + SPOTS[i][0] * ux * k, oy + SPOTS[i][1] * uy * k, cw * k, ch * k));
    }
    wins.forEach((w, i) => w.classList.toggle("f", i === focus));
    dots.forEach((m, i) => m.classList.toggle("f", i === focus));
    const wsH = [1, 2, 3, 4].map((n) => (n === cluster + 1 ? `<b>◆${n}</b>` : n)).join(" ");
    if (wsH !== wsNow) ws.innerHTML = wsNow = wsH;
    put(title, APPS[focus].t);
    put(tag, WM_TAG[mode]);
  }
  const step = () => { focus = (focus + 1) % wins.length; layout(); };
  const start = () => { if (running) return; running = true; layout(); if (!RM) timer = window.setInterval(step, 1800); };
  const stop = () => { running = false; clearInterval(timer); };
  const clk = () => put(clock, new Date().toTimeString().slice(0, 5));
  const onClick = (e: MouseEvent) => {
    const w = (e.target as Element).closest<HTMLElement>(".wm-win");
    if (w) { focus = wins.indexOf(w); layout(); }
  };
  frame.addEventListener("click", onClick);
  const offResize = onResize(() => { measure(); layout(); });
  clk();
  const tick = window.setInterval(() => { if (running) clk(); }, 10000);
  const unsee = whenVisible(frame, () => { clk(); start(); }, stop);
  return {
    setMode(m: WmMode) { mode = m; layout(); },
    dispose() { stop(); clearInterval(tick); unsee(); offResize(); frame.removeEventListener("click", onClick); },
  };
}
