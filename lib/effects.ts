// Everything on the page that reacts to the pointer or to scrolling, wired once over the markup the
// server rendered: card lights and tilt, title decoding, reveal, counters, meters,
// copy buttons, and the housekeeping that keeps a resting page at zero main-thread work.
// All of it is imperative on purpose. These effects toggle classes and write transforms on elements
// React rendered but never re-renders with different props, so no animation costs a React render.
import { RM, epoch, later, whenVisible, zoomOf } from "./dom";

/** wires one page, the <main> it is given; returns the function that unwires it */
export function startEffects(root: HTMLElement) {
  const $ = <T extends Element = HTMLElement>(s: string, r: ParentNode = root) => r.querySelector<T>(s);
  const $$ = <T extends Element = HTMLElement>(s: string, r: ParentNode = root) => [...r.querySelectorAll<T>(s)];
  const ac = new AbortController(), passive = { signal: ac.signal, passive: true } as const, on = { signal: ac.signal } as const;
  const stops: (() => void)[] = [() => ac.abort()];
  const timers = new Set<ReturnType<typeof setInterval>>();
  const every = (fn: () => void, ms: number) => { const id = setInterval(fn, ms); timers.add(id); return id; };
  const stop = (id: ReturnType<typeof setInterval>) => { clearInterval(id); timers.delete(id); };
  stops.push(() => timers.forEach((id) => clearInterval(id)));
  const observe = (io: IntersectionObserver, els: Element[]) => { els.forEach((e) => io.observe(e)); stops.push(() => io.disconnect()); return io; };
  const visible = (el: Element, a: () => void, b?: () => void) => stops.push(whenVisible(el, a, b));

  /* ---------------- card life: rails, corners, grid sweep, edge glow, tilt ---------------- */
  // a rail rests on a frame in which its colour stands in the panel, a little higher or lower from one
  // framed surface to the next, and runs on from there under the pointer
  // (written on the rail itself: a custom property on the card would restyle everything inside it)
  $$(".card, .mon-frame, .hero-frame, .cmd, .faq details").forEach((el, i) => {
    const rail = $<HTMLElement>(":scope > .fx-rail", el);
    if (!rail) return;
    rail.style.animationDelay = (-0.6 - (i % 4) * 0.15).toFixed(2) + "s";
  });

  if (!RM) {
    const fine = matchMedia("(pointer: fine)").matches;
    $$(".card, .mon-frame, .hero-frame").forEach((el) => {
      const grid = $(":scope > .fx-grid", el);
      if (!grid) return;
      // the two lights only exist while a pointer is around, so they are made on the first visit
      // instead of being sent, parsed and hydrated for every card of the page
      let sheen: CSSStyleDeclaration, edge: CSSStyleDeclaration, lit: CSSStyleDeclaration, made = false;
      const make = () => {
        made = true;
        const edgeEl = document.createElement("i"), litEl = document.createElement("b"), sheenEl = document.createElement("b");
        edgeEl.className = "fx-edge"; edgeEl.setAttribute("aria-hidden", "true"); edgeEl.append(litEl);
        grid.before(edgeEl); grid.append(sheenEl);
        sheen = sheenEl.style; edge = edgeEl.style; lit = litEl.style;
      };
      const tilt = fine && !el.closest(".faq") && !el.classList.contains("hero-frame");
      let cx = 0, cy = 0, q = 0, lit0 = 0, r: DOMRect | null = null, re = -1;
      const k = el.classList.contains("mon-frame") ? 2.4 : el.classList.contains("src") ? 4 : 5.2, st = el.style;
      // the sheen and the lit edge are two small discs of light, each its own layer, moved by a short
      // transform transition: following the pointer never repaints or restyles the card, and the
      // compositor does the travelling (a bare transform write would re-layerize the page each frame).
      // The tilt angles are registered as non-inherited in the stylesheet, so they restyle the card alone.
      const apply = () => {
        q = 0;
        if (!made) make();
        if (re !== epoch() || !r) { re = epoch(); r = el.getBoundingClientRect(); }
        const x = (cx - r.left) / r.width, y = (cy - r.top) / r.height;
        const z = zoomOf(el);
        sheen.transform = lit.transform = `translate3d(${((cx - r.left) / z).toFixed(1)}px,${((cy - r.top) / z).toFixed(1)}px,0)`;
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
        // a card taller than this is a list to read: turned, its far edge would swing by many pixels
        lit0 = requestAnimationFrame(() => { lit0 = 0; el.classList.add("on"); if (tilt && el.offsetHeight < 640) el.classList.add("tilt"); wake(); });
      }, on);
      el.addEventListener("pointerleave", () => {
        cancelAnimationFrame(q); cancelAnimationFrame(lit0); q = lit0 = 0;
        el.classList.remove("on"); wake();
        if (tilt) { st.setProperty("--tx", "0deg"); st.setProperty("--ty", "0deg"); }
        if (made) edge.setProperty("--ed", "0");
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

  /* ---------------- in-page links land exactly ----------------
     The long static blocks are content-visibility: auto from the first paint (globals.css), each
     reserving its measured height. Where a layout was not measured the height is an estimate, so a
     smooth scroll across blocks that render on the way can end off its mark: when the scroll ends,
     the target is put exactly in place. A visitor who takes the scroll over (wheel, touch, key,
     pointer) ends that: the page is never moved under their hand. */
  let goal: HTMLElement | null = null;
  // (looked at three times: blocks that come into range at the end of the scroll render a moment later)
  const settle = (t: HTMLElement, tries = 3) => () => {
    if (ac.signal.aborted || goal !== t) return;
    // (its place in the document, not its box: a head that is still sliding in would read too low)
    let y = 0;
    for (let n: HTMLElement | null = t; n; n = n.offsetParent as HTMLElement | null) y += n.offsetTop;
    const off = y - scrollY - (parseFloat(getComputedStyle(document.documentElement).scrollPaddingTop) || 0);
    if (Math.abs(off) > 2) scrollBy({ top: off, behavior: "instant" });
    if (tries > 1) setTimeout(settle(t, tries - 1), 200);
  };
  const landed = (t: HTMLElement) => {
    goal = t;
    if ("onscrollend" in window) addEventListener("scrollend", settle(t), { signal: ac.signal, once: true });
    else setTimeout(settle(t), 1200);
  };
  const mine = () => { goal = null; };
  for (const ev of ["wheel", "touchstart", "keydown", "pointerdown"]) addEventListener(ev, mine, passive);
  document.addEventListener("click", (e) => {
    const a = (e.target as Element).closest?.('a[href^="#"]');
    const t = a && $(`[id="${CSS.escape(a.getAttribute("href")!.slice(1))}"]`);
    if (t && t.id !== "top") landed(t);
  }, on);
  // a link straight to a section: the fonts arrive after the browser has jumped there and move it
  if (location.hash.length > 1) {
    const t = $(`[id="${CSS.escape(location.hash.slice(1))}"]`);
    if (t) { landed(t); document.fonts.ready.then(() => later(settle(t))); }
  }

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
        // a card's rail flows only while the pointer is on the card: at rest it holds still, so a page
        // full of cards draws no frames at all (83 rails kept the compositor at 60 fps)
        const run = !el.closest(".zz, .rv.wait") && (!el.classList.contains("fx-rail") || !!el.parentElement?.classList.contains("on"));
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
    navigator.clipboard?.writeText(b.dataset.copy ?? t).then(() => { b.textContent = "copied"; setTimeout(() => { b.textContent = "copy"; }, 1200); }, () => {});
  }, on);

  /* ---------------- xcy: the cycling command list and the counters ---------------- */
  const cmds = $(".cmds");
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
  const meters = $(".road, .phases");
  if (meters) visible(meters, () => $$(".meter i", meters).forEach((m) => { m.style.transform = `scaleX(${+m.dataset.w! / 100})`; }));

  /* ---------------- reveal ---------------- */
  // what is on screen when the page starts is simply there; what is not waits, hidden, for its turn
  let speed = 0, y0 = scrollY, t0 = 0;                              // px per ms, between the last two scroll events
  addEventListener("scroll", (e) => { speed = Math.abs(scrollY - y0) / Math.max(1, e.timeStamp - t0); y0 = scrollY; t0 = e.timeStamp; }, passive);
  const rio = observe(new IntersectionObserver((es) => {
    for (const e of es) {
      if (e.isIntersecting) {
        rio.unobserve(e.target);
        if (!e.target.classList.contains("wait")) continue;
        // whoever jumps or scrolls fast is looking for something: the card is there at once
        if (speed > 2 || e.boundingClientRect.top < innerHeight * 0.55) e.target.classList.add("now");
        e.target.classList.replace("wait", "in");
      }
      else if (!RM) e.target.classList.add("wait");
    }
    wake();
    // (from the first pixel on: a share of a tall card would leave a screen half empty before it shows)
  }), $$(".rv:not(.in)"));
  // the long comparison is several screens tall: folding it from far down would leave the reader in a
  // later section, so its card comes back into view; Escape folds it from anywhere inside
  $$<HTMLDetailsElement>(".cmx").forEach((d) => {
    const head = $("summary", d)!;
    d.addEventListener("toggle", () => {
      if (!d.open && d.getBoundingClientRect().top < 0) d.closest(".card")!.scrollIntoView({ behavior: "instant", block: "start" });
    }, on);
    d.addEventListener("keydown", (e) => { if (e.key === "Escape" && d.open) { d.open = false; head.focus({ preventScroll: true }); } }, on);
  });

  return () => stops.forEach((f) => f());
}
