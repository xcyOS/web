// 02 / desktop: six windows laid out the way each compositor does it. Windows move by transform
// only (compositor); a size is set once per slot and never animated. React renders the windows,
// this module only places them.
import { RM, onResize, whenVisible } from "../dom";
import { APPS, WM_TAG, type WmMode } from "./desktop-data";

export interface DesktopParts {
  frame: HTMLElement; strip: HTMLElement; mini: HTMLElement;
  tag: HTMLElement; ws: HTMLElement; title: HTMLElement; clock: HTMLElement;
}

export function startDesktop({ frame, strip, mini, tag, ws, title, clock }: DesktopParts) {
  const wins = [...strip.children] as HTMLElement[], dots = [...mini.children] as HTMLElement[];
  let mode: WmMode = "niri", focus = 0, timer = 0, running = false, wsNow = "", zed = false;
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
    if (mode === "niri") {
      // scrolling columns: each column ~ 46% wide, view scrolls to keep focus visible
      const cw = W * 0.46, start = 16 - Math.max(0, focus * (cw + gap) - (W - cw) / 2);
      wins.forEach((w, i) => place(w, start + i * (cw + gap), 0, cw, H));
    } else if (mode === "labwc") {
      // stacking: the four windows of the workspace cascade, the focused one on top
      const vis = [0, 1, 2, 3].map((k) => (Math.floor(focus / 4) * 4 + k) % wins.length);
      wins.forEach((w, i) => {
        const k = vis.indexOf(i);
        if (k < 0) { w.style.zIndex = ""; return place(w, W + 40, 0); }
        w.style.zIndex = String(i === focus ? 5 : k + 1);
        place(w, 14 + k * 0.145 * (W - 28), k * 0.085 * H, 0.54 * (W - 28), 0.72 * H);
      });
    } else {
      // hyprland: dwindle. mango: a master and a stack. The first 4 windows of the visible workspace
      const vis = [0, 1, 2, 3].map((k) => (Math.floor(focus / 4) * 4 + k) % wins.length);
      const r = mode === "mango" ? [[0, 0, .55, 1], [.55, 0, .45, 1 / 3], [.55, 1 / 3, .45, 1 / 3], [.55, 2 / 3, .45, 1 / 3]] : [[0, 0, .55, 1], [.55, 0, .45, .5], [.55, .5, .225, .5], [.775, .5, .225, .5]];
      wins.forEach((w, i) => {
        const k = vis.indexOf(i);
        if (k < 0) return place(w, W + 40, 0);                     // slides out at the size it has
        const [a, b, c, dd] = r[k];
        place(w, 14 + a * (W - 28) + (a ? gap / 2 : 0), b * H + (b ? gap / 2 : 0), c * (W - 28) - gap / 2, dd * H - (dd < 1 ? gap / 2 : 0));
      });
    }
    if (mode !== "labwc" && zed) wins.forEach((w) => (w.style.zIndex = ""));
    if (zed !== (mode === "labwc")) strip.classList.toggle("stk", (zed = mode === "labwc"));   // stacked windows are opaque
    wins.forEach((w, i) => w.classList.toggle("f", i === focus));
    dots.forEach((m, i) => m.classList.toggle("f", i === focus));
    const wsH = mode === "niri" ? "<b>1</b> 2 3" : [1, 2].map((n) => (n === Math.floor(focus / 4) + 1 ? `<b>${n}</b>` : n)).join(" ");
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
