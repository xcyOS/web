// Everything on the page that reacts to the pointer or to scrolling, wired once over the markup the
// server rendered: card lights and tilt, title decoding, reveal, the nav highlight, counters, meters,
// copy buttons, and the housekeeping that keeps a resting page at zero main-thread work.
// All of it is imperative on purpose. These effects toggle classes and write transforms on elements
// React rendered but never re-renders with different props, so no animation costs a React render.
import { RM, epoch, later, whenVisible } from "./dom";

const $ = <T extends Element = HTMLElement>(s: string, r: ParentNode = document) => r.querySelector<T>(s);
const $$ = <T extends Element = HTMLElement>(s: string, r: ParentNode = document) => [...r.querySelectorAll<T>(s)];

/** wires the page; returns the function that unwires it */
export function startEffects() {
  const ac = new AbortController(), passive = { signal: ac.signal, passive: true } as const, on = { signal: ac.signal } as const;
  const stops: (() => void)[] = [() => ac.abort()];
  const timers = new Set<ReturnType<typeof setInterval>>();
  const every = (fn: () => void, ms: number) => { const id = setInterval(fn, ms); timers.add(id); return id; };
  const stop = (id: ReturnType<typeof setInterval>) => { clearInterval(id); timers.delete(id); };
  stops.push(() => timers.forEach((id) => clearInterval(id)));
  const observe = (io: IntersectionObserver, els: Element[]) => { els.forEach((e) => io.observe(e)); stops.push(() => io.disconnect()); return io; };
  const visible = (el: Element, a: () => void, b?: () => void) => stops.push(whenVisible(el, a, b));

  /* ---------------- card life: rails, corners, grid sweep, edge glow, tilt ---------------- */
  // every framed surface gets its own phase and direction for the flowing rail, in document order
  $$(".card, .mon-frame, .hero-frame, .cmd, .faq details").forEach((el, i) => {
    el.style.setProperty("--rail-d", (-(i * 1.37) % 9).toFixed(2) + "s");
    if (i % 2) el.style.setProperty("--rail-dir", "reverse");
  });

  if (!RM) {
    const fine = matchMedia("(pointer: fine)").matches;
    $$(".card, .mon-frame, .hero-frame").forEach((el) => {
      const sheenEl = $(":scope > .fx-grid > b", el), edgeEl = $(":scope > .fx-edge", el), litEl = $(":scope > .fx-edge > b", el);
      if (!sheenEl || !edgeEl || !litEl) return;
      const tilt = fine && !el.closest(".faq") && !el.classList.contains("hero-frame");
      let cx = 0, cy = 0, q = 0, lit0 = 0, r: DOMRect | null = null, re = -1;
      const k = el.classList.contains("mon-frame") ? 2.4 : el.classList.contains("src") ? 4 : 5.2, st = el.style;
      // the sheen and the lit edge are two small discs of light, each its own layer, moved by a short
      // transform transition: following the pointer never repaints or restyles the card, and the
      // compositor does the travelling (a bare transform write would re-layerize the page each frame).
      // The tilt angles are registered as non-inherited in the stylesheet, so they restyle the card alone.
      const sheen = sheenEl.style, edge = edgeEl.style, lit = litEl.style;
      const apply = () => {
        q = 0;
        if (re !== epoch() || !r) { re = epoch(); r = el.getBoundingClientRect(); }
        const x = (cx - r.left) / r.width, y = (cy - r.top) / r.height;
        sheen.transform = lit.transform = `translate3d(${(cx - r.left).toFixed(1)}px,${(cy - r.top).toFixed(1)}px,0)`;
        // edge proximity 0..1: strongest when the pointer is near a border
        const ed = 1 - Math.min(x, 1 - x, y, 1 - y) * 2;
        edge.setProperty("--ed", Math.max(0, ed * ed).toFixed(3));
        if (tilt) { st.setProperty("--tx", ((x - 0.5) * k).toFixed(2) + "deg"); st.setProperty("--ty", ((0.5 - y) * k).toFixed(2) + "deg"); }
      };
      el.addEventListener("pointermove", (e) => { cx = e.clientX; cy = e.clientY; if (!q) q = requestAnimationFrame(apply); }, passive);
      // on enter the lights are placed first, while they have no transition, and the card lights up a
      // frame later: they appear under the pointer instead of flying in from where they were left
      el.addEventListener("pointerenter", (e) => {
        cx = e.clientX; cy = e.clientY; cancelAnimationFrame(q); re = -1; apply();
        cancelAnimationFrame(lit0);
        lit0 = requestAnimationFrame(() => { lit0 = 0; el.classList.add("on"); if (tilt) el.classList.add("tilt"); });
      }, on);
      el.addEventListener("pointerleave", () => {
        cancelAnimationFrame(q); cancelAnimationFrame(lit0); q = lit0 = 0;
        el.classList.remove("on");
        if (tilt) { st.setProperty("--tx", "0deg"); st.setProperty("--ty", "0deg"); }
        edge.setProperty("--ed", "0");
      }, on);
    });

    // decode effect on titles: scramble, then lock left to right
    const SCR = "▒▓░/\\|-+=<>*x◆#%01ｱｶｻ";
    const decode = (el: HTMLElement) => {
      if (el.dataset.dec === "1") return;
      el.dataset.dec = "1";
      const fin = el.dataset.txt || (el.dataset.txt = el.textContent || "");
      let f = 0;
      const n = fin.length;
      const id = every(() => {
        f++;
        const lock = Math.floor((f * n) / 14);
        el.textContent = [...fin].map((ch, i) => (i < lock || ch === " " ? ch : SCR[(Math.random() * SCR.length) | 0])).join("");
        if (lock >= n) { stop(id); el.textContent = fin; el.dataset.dec = "0"; }
      }, 32);
    };
    $$(".pj-t, .mt, .lin-n, .ph-t, .mon-t, .cta-t").forEach((t) => {
      if (t.children.length) return;
      (t.closest(".card, .monitor, .ph") || t).addEventListener("pointerenter", () => decode(t), on);
    });
    // decode each section head once as it scrolls in
    const once = observe(new IntersectionObserver((es) => es.forEach((e) => {
      if (!e.isIntersecting) return;
      const sx = $(".sx", e.target);
      if (sx) decode(sx);
      once.unobserve(e.target);
    }), { threshold: 0.6 }), $$(".sech"));

    // spotlight sweep on list rows
    $$(".sg li, .lin li, .ph li, .pf").forEach((li) => li.addEventListener("pointerenter", () => {
      li.classList.remove("ping"); void li.offsetWidth; li.classList.add("ping");
    }, on));
  }

  /* ---------------- offscreen: skip rendering whole sections until they near the viewport ----------------
     measured first, so each block reserves its real height and anchors and the scrollbar never jump */
  if ("contentVisibility" in document.documentElement.style) later(() => {
    if (ac.signal.aborted) return;
    const blocks = $$(".mani, #stackgrid, .tune, .verify, .lineage, .faq").filter((b) => !b.classList.contains("cv"));
    const hs = blocks.map((b) => b.offsetHeight);
    blocks.forEach((b, i) => { b.style.containIntrinsicSize = `auto ${hs[i]}px`; b.classList.add("cv"); });
  });

  /* ---------------- offscreen: pause CSS animations (rails, leds, cursors, dashes, ticker) ---------------- */
  // An infinite animation runs on the compositor only while its element is visibly painted. Under a card
  // that is still waiting to reveal (opacity 0) or is off screen it falls back to the main thread and
  // forces a style pass every frame, so it only plays when neither is true.
  // One pass serves every observer: the class changes of a frame land first, then on the next frame the
  // document's CSS animations are listed once (that call flushes style, which the frame needed anyway)
  // and each is paused or resumed. What was last asked of an animation is remembered, because reading
  // playState would flush style again for every one of them.
  const held = new WeakSet<Animation>();
  let wq = 0;
  const wake = () => {
    if (wq) return;
    wq = requestAnimationFrame(() => {
      wq = 0;
      if (!document.getAnimations) return;
      for (const a of document.getAnimations()) {
        if (!(a as CSSAnimation).animationName) continue;           // CSS animations only, not transitions
        const el = (a.effect as KeyframeEffect | null)?.target;
        if (!el) continue;
        const run = !el.closest(".zz, .rv:not(.in)");
        if (run && held.has(a)) { held.delete(a); a.play(); } else if (!run && !held.has(a)) { held.add(a); a.pause(); }
      }
    });
  };
  stops.push(() => cancelAnimationFrame(wq));
  // the class alone is not enough: inside a content-visibility block that the browser is skipping,
  // style is never recomputed, so a paused rule never lands and the animation keeps ticking the
  // main thread every frame. Pausing the Animation objects directly works whatever the style state.
  observe(new IntersectionObserver((es) => {
    for (const e of es) e.target.classList.toggle("zz", !e.isIntersecting);
    wake();
  }, { rootMargin: "120px 0px" }), $$(".fx, .monitor, .ph, .lin, .lin-merge, .ticker-outer, .hero-frame, .road"));

  /* ---------------- lineage merge lines: marching dashes ----------------
     an SVG stroke animation can never run on the compositor, so as CSS it forced a style pass every
     frame; stepping it by hand at the same 8 steps per 1.2 s costs ~7 small updates a second, on screen only */
  const svg = $<SVGElement>(".lin-merge"), path = svg && $<SVGPathElement>("path", svg);
  if (svg && path && !RM) {
    let o = 0, id: ReturnType<typeof setInterval> | 0 = 0;
    visible(svg, () => { if (!id) id = every(() => { o = (o + 1) % 8; path.style.strokeDashoffset = String(-o); }, 150); }, () => { if (id) stop(id); id = 0; });
  }

  /* ---------------- copy buttons ---------------- */
  document.addEventListener("click", (e) => {
    const b = (e.target as Element).closest<HTMLButtonElement>(".cp");
    if (!b || !b.parentElement) return;
    const t = (b.parentElement.textContent || "").replace(/^\$\s*/, "").replace(/copy$|copied$/, "").trim();
    navigator.clipboard?.writeText(t).then(() => { b.textContent = "copied"; setTimeout(() => { b.textContent = "copy"; }, 1200); }, () => {});
  }, on);

  /* ---------------- xcy: the cycling command list and the counters ---------------- */
  const cmds = $("#cmds");
  if (cmds && !RM) {
    const rows = $$("div", cmds);
    let i = 0, id: ReturnType<typeof setInterval> | 0 = 0;
    visible(cmds, () => {
      if (!id) id = every(() => { rows[(i + rows.length - 1) % rows.length].classList.remove("hl"); rows[i].classList.add("hl"); i = (i + 1) % rows.length; }, 900);
    }, () => { if (id) stop(id); id = 0; });
  }
  $$("[data-count]").forEach((n) => {
    if (n.dataset.done) return;
    const to = +n.dataset.count!, suf = n.dataset.suffix || "";
    n.textContent = "0";                                            // the server wrote the final value; count up to it
    visible(n, () => {
      if (n.dataset.done) return;
      n.dataset.done = "1";
      const t0 = performance.now();
      (function f(t: number) {
        const p = Math.min(1, (t - t0) / 1200), v = Math.round(to * (1 - Math.pow(1 - p, 3)));
        n.textContent = v + (p === 1 ? suf : "");
        if (p < 1) requestAnimationFrame(f);
      })(t0);
    });
  });

  /* ---------------- roadmap meters ---------------- */
  const road = $("#road");
  if (road) visible(road, () => $$(".meter i", road).forEach((m) => { m.style.transform = `scaleX(${+m.dataset.w! / 100})`; }));

  /* ---------------- reveal + nav highlight ---------------- */
  const rio = observe(new IntersectionObserver((es) => {
    const seen = es.filter((e) => e.isIntersecting);
    for (const e of seen) { e.target.classList.add("in"); rio.unobserve(e.target); }
    if (seen.length) wake();
  }, { threshold: 0.08 }), $$(".rv:not(.in)"));
  const navs = $$(".nv");
  // every section head lights the nav entry it belongs to (sections without their own entry, like tuning
  // or xcy, light the nearest one above them), so the highlight is never stale between entries
  const owner = new Map<Element, string>();
  let cur = "";
  $$(".sech").forEach((h) => { if (navs.some((n) => n.getAttribute("href") === "#" + h.id)) cur = "#" + h.id; owner.set(h, cur); });
  observe(new IntersectionObserver((es) => es.forEach((e) => {
    if (!e.isIntersecting) return;
    const id = owner.get(e.target);
    navs.forEach((n) => n.classList.toggle("on", n.getAttribute("href") === id));
  }), { rootMargin: "-40% 0px -55% 0px" }), [...owner.keys()]);

  return () => stops.forEach((f) => f());
}
