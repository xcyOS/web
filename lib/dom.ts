// Browser-side helpers shared by every live part of the page. Nothing here runs per frame at rest.
// The module is also evaluated on the server while client components prerender, so every read of
// the environment is guarded and the values are only used from effects and event handlers.

const browser = typeof window !== "undefined";
const mq = (q: string) => browser && matchMedia(q).matches;

type Hints = Navigator & { deviceMemory?: number; connection?: { saveData?: boolean } };

/** the visitor asked for reduced motion */
export const RM = mq("(prefers-reduced-motion: reduce)");
/** phones, small laptops and data-saver: half the canvas pixels and 30 fps for the always-on visuals */
export const LOWP =
  browser &&
  (mq("(pointer: coarse)") ||
    (navigator.hardwareConcurrency || 8) <= 4 ||
    ((navigator as Hints).deviceMemory || 8) <= 4 ||
    !!(navigator as Hints).connection?.saveData);
/** minimum milliseconds between frames of the always-on visuals: about 90 fps at most (every second
 *  frame of a 180 Hz screen, every frame of a 60 Hz one), so a fast screen does not draw the cube
 *  twice as often as anyone can see */
export const FRAME = LOWP ? 1000 / 30 - 2 : 1000 / 90 - 2;

/** start heavy visuals after the first paint, one per frame */
export const later = (fn: () => void) => requestAnimationFrame(() => setTimeout(fn, 0));
/** run fn once the page is idle after load (at most `max` ms later) */
export const idle = (fn: () => void, max = 1000): number =>
  typeof requestIdleCallback === "function" ? requestIdleCallback(fn, { timeout: max }) : later(fn);
export const sleep = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));
export const css = (v: string) => getComputedStyle(document.documentElement).getPropertyValue(v).trim();
export const esc = (s: string) => s.replace(/[&<>]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;" })[c] as string);
/** terminal sims: runs of spaces become fixed-width gaps, so screen readers don't read space-aligned
    columns as text (WCAG F33/F34) while the monospace layout stays exactly the same */
export const gap = (h: string) => h.replace(/ {2,}/g, (m) => `<i class=gp style="--n:${m.length}"></i>`);

/** run `on` when el is visible and `off` when it is not; returns a disposer */
export function whenVisible(el: Element, on: () => void, off?: () => void) {
  const io = new IntersectionObserver((es) => es.forEach((e) => (e.isIntersecting ? on() : off?.())), { threshold: 0.15 });
  io.observe(el);
  return () => io.disconnect();
}

/** for one-shot terminal sims: hold() resolves at once while el is on screen and otherwise waits
    until it scrolls back, so a sim never rewrites DOM nobody can see */
export function gate(el: Element) {
  let vis = false, wake: (() => void)[] = [];
  const dispose = whenVisible(el, () => { vis = true; wake.forEach((f) => f()); wake = []; }, () => { vis = false; });
  const hold = () => (vis ? Promise.resolve() : new Promise<void>((f) => wake.push(f)));
  return { hold, dispose };
}

// one rAF-coalesced resize pass for everything
const resizers = new Set<() => void>();
let rzq = 0;
export function onResize(fn: () => void) {
  resizers.add(fn);
  return () => { resizers.delete(fn); };
}

// layout epoch: bumped whenever boxes may have moved (scroll, resize, a panel opening). Pointer handlers
// keep an element's rect for as long as the epoch stands, instead of forcing style and layout on every move
let epochNow = 0;
export const epoch = () => epochNow;
const moved = () => { epochNow++; };

if (browser) {
  addEventListener("resize", () => { if (!rzq) rzq = requestAnimationFrame(() => { rzq = 0; resizers.forEach((f) => f()); }); }, { passive: true });
  addEventListener("scroll", moved, { passive: true });
  addEventListener("resize", moved, { passive: true });
  document.addEventListener("toggle", moved, true);
}

/** FLIP: a layout change lands in one step, then plays back as transform animations on the compositor.
    el grows from its old box to the new one, and whatever sits after it on screen slides into place,
    so resizing a panel costs two layouts in total instead of one for every frame of the animation. */
/** the CSS zoom an element is drawn with (wide screens zoom the page column, see globals.css): screen
    pixels from getBoundingClientRect and pointer events divide by it to become the element's own */
export const zoomOf = (el: Element) => (el as Element & { currentCSSZoom?: number }).currentCSSZoom || 1;

export function flip(el: HTMLElement, mutate: () => void, ms = 500) {
  if (RM || !el.animate) { mutate(); moved(); return; }
  const after: Element[] = [];
  for (let n: Element | null = el; n && n !== document.body; n = n.parentElement)
    for (let s = n.nextElementSibling; s; s = s.nextElementSibling) after.push(s);
  const a = el.getBoundingClientRect(), tops = after.map((f) => f.getBoundingClientRect().top);
  mutate(); moved();
  const b = el.getBoundingClientRect(), o = { duration: ms, easing: "cubic-bezier(.2,.8,.2,1)" }, z = zoomOf(el);
  if (!b.width || !b.height) return;
  el.animate({
    translate: [`${((a.left + a.width / 2 - b.left - b.width / 2) / z).toFixed(2)}px ${((a.top + a.height / 2 - b.top - b.height / 2) / z).toFixed(2)}px`, "0px 0px"],
    scale: [`${(a.width / b.width).toFixed(4)} ${(a.height / b.height).toFixed(4)}`, "1 1"],
  }, o);
  after.forEach((f, i) => {
    const r = f.getBoundingClientRect(), dy = tops[i] - r.top;
    if (!dy || Math.min(r.top, tops[i]) > innerHeight || r.bottom + Math.abs(dy) < 0) return;    // only what is on screen at either end
    f.animate({ translate: [`0px ${(dy / zoomOf(f)).toFixed(2)}px`, "0px 0px"] }, o);
  });
}

// A canvas can hand its bitmap to a worker only once, and a canvas that has had a context cannot get
// another kind. The engines therefore work on canvases inside a slot that React renders but never
// looks into: the first take returns the server-rendered canvas, every later take swaps in a clone.
const taken = new WeakSet<Element>();
export function freshCanvas(slot: Element) {
  let c = slot.firstElementChild as HTMLCanvasElement;
  if (taken.has(c)) { const r = c.cloneNode() as HTMLCanvasElement; c.replaceWith(r); c = r; }
  taken.add(c);
  return c;
}
