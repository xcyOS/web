// 02 / desktop: the camera over xcywm's canvas. React renders the plane and its windows once, this module
// moves the camera: one transform for the plane and one offset for the dots, and no frame at rest.
import { RM, onResize, whenVisible } from "../dom";
import { PARTS } from "./desktop-data";

/** the desk is drawn 1280x720 and scaled to the screen; the bar takes the top 32 of it */
const W = 1280, H = 720, MID = (H + 32) / 2, STEP = 40, NEAR = 0.84;
type View = { x: number; y: number; z: number };

const right = Math.max(...PARTS.map((p) => p.x + p.w)), bottom = Math.max(...PARTS.map((p) => p.y + p.h));
const FIT: View = { x: right / 2, y: bottom / 2, z: Math.min((W - 60) / right, (H - 150) / bottom) };
const windows = PARTS.flatMap((p, i) => (p.title ? [i] : []));
/** where the camera goes by itself: along one cluster, out to everything, into the other */
const ROUND = [windows[0], windows[2], windows[1], -1, windows[4], windows[3], windows[5], -1];
const viewOf = (i: number): View => (i < 0 ? FIT : { x: PARTS[i].x + PARTS[i].w / 2, y: PARTS[i].y + PARTS[i].h / 2, z: NEAR });

export function startDesktop({ screen, desk, plane, dots, onFocus, onTake }: { screen: HTMLElement; desk: HTMLElement; plane: HTMLElement; dots: HTMLElement; onFocus: (i: number) => void; onTake: () => void }) {
  const parts = [...plane.children] as HTMLElement[];
  let at = viewOf(ROUND[0]), k = 1, raf = 0, timer = 0, turn = 0, alone = !RM, seen = false;
  const draw = () => {
    const left = at.x * at.z - W / 2, top = at.y * at.z - MID, step = STEP * at.z * (at.z < 0.5 ? 2 : 1);
    plane.style.transform = `translate(${-left}px,${-top}px) scale(${at.z})`;
    dots.style.backgroundSize = `${step}px ${step}px`;
    dots.style.backgroundPosition = `${-left}px ${-top}px`;
  };
  const focus = (i: number) => { parts.forEach((p, n) => p.classList.toggle("f", n === i)); onFocus(i); };
  const halt = () => { cancelAnimationFrame(raf); raf = 0; };
  function go(i: number) {
    halt();
    focus(i);
    const from = at, to = viewOf(i);
    if (RM) { at = to; draw(); return; }
    let t0 = 0;
    const frame = (now: number) => {
      t0 ||= now;
      const t = Math.min(1, (now - t0) / 850), e = t * t * (3 - 2 * t), z = from.z * (to.z / from.z) ** e;
      // while the zoom changes, the plane slides by how much of it is in view, so the picture never races
      const m = Math.abs(from.z - to.z) < 1e-3 ? e : (1 / z - 1 / from.z) / (1 / to.z - 1 / from.z);
      at = { x: from.x + (to.x - from.x) * m, y: from.y + (to.y - from.y) * m, z };
      draw();
      raf = t < 1 ? requestAnimationFrame(frame) : 0;
    };
    raf = requestAnimationFrame(frame);
  }
  const plan = () => { clearInterval(timer); if (alone && seen) timer = window.setInterval(() => { turn = (turn + 1) % ROUND.length; go(ROUND[turn]); }, 2600); };
  const setAlone = (on: boolean) => { alone = on; plan(); };
  const take = () => { setAlone(false); onTake(); };

  // a drag moves the camera and lets go of it with its speed; a press that did not move picks the window under it
  let held: { id: number; x: number; y: number; vx: number; vy: number; t: number; far: number } | null = null;
  const down = (e: PointerEvent) => {
    if (e.button) return;
    halt();
    held = { id: e.pointerId, x: e.clientX, y: e.clientY, vx: 0, vy: 0, t: e.timeStamp, far: 0 };
  };
  const push = (dx: number, dy: number) => {
    at = { ...at, x: Math.max(0, Math.min(right, at.x - dx / at.z)), y: Math.max(0, Math.min(bottom, at.y - dy / at.z)) };
    draw();
  };
  const move = (e: PointerEvent) => {
    if (held?.id !== e.pointerId) return;
    const dx = (e.clientX - held.x) / k, dy = (e.clientY - held.y) / k, dt = Math.max(1, e.timeStamp - held.t);
    held.far += Math.abs(dx) + Math.abs(dy);
    if (held.far > 6 && !screen.hasPointerCapture(e.pointerId)) { screen.setPointerCapture(e.pointerId); take(); focus(-2); }
    held = { ...held, x: e.clientX, y: e.clientY, t: e.timeStamp, vx: held.vx * 0.6 + (dx / dt) * 0.4, vy: held.vy * 0.6 + (dy / dt) * 0.4 };
    push(dx, dy);
  };
  const up = (e: PointerEvent) => {
    if (held?.id !== e.pointerId) return;
    let { vx, vy } = held, last = e.timeStamp;
    const still = held.far <= 6 || RM || last - held.t > 80;
    if (held.far <= 6 && e.type === "pointerup") {
      const i = parts.indexOf((e.target as Element).closest<HTMLElement>(".wm-part")!);
      if (i >= 0) { take(); go(i); }
    }
    held = null;
    if (still) return;
    const glide = (now: number) => {
      const dt = Math.min(50, Math.max(0, now - last));
      last = now;
      push(vx * dt, vy * dt);
      const slow = Math.exp(-dt / 260);
      vx *= slow; vy *= slow;
      raf = Math.hypot(vx, vy) > 0.02 ? requestAnimationFrame(glide) : 0;
    };
    raf = requestAnimationFrame(glide);
  };
  const on = [["pointerdown", down], ["pointermove", move], ["pointerup", up], ["pointercancel", up]] as const;
  on.forEach(([n, f]) => screen.addEventListener(n, f));
  // the box is measured without the page's own zoom, the pointer with it
  const fit = () => { desk.style.transform = `scale(${screen.clientWidth / W})`; k = screen.getBoundingClientRect().width / W; };
  const offResize = onResize(fit);
  fit();
  draw();
  focus(ROUND[0]);
  const unsee = whenVisible(screen, () => { seen = true; plan(); }, () => { seen = false; plan(); });
  return {
    go(i: number) { setAlone(false); go(i); },
    setAlone,
    dispose() { halt(); clearInterval(timer); unsee(); offResize(); on.forEach(([n, f]) => screen.removeEventListener(n, f)); },
  };
}
