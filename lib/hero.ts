// Starts the hero cube in its canvas slot. The engine draws in a module worker on an OffscreenCanvas,
// then on this thread, then as 2D blits; the page only measures, rasterises the font-dependent bits
// (letter masks, glyph atlas) and forwards the pointer. See lib/engines/hero.ts for the renderer.
import { FRAME, RM, css, epoch, flip, freshCanvas, later, zoomOf } from "./dom";
import { onTheme, themeNumbers } from "./theme";
import { FACE_GLYPHS, HERO_GLY, HUD_NAME } from "./engines/hero-glyphs";
import type { EngineReply, HeroApi, HeroAtlas, HeroLetters, HeroMsg, HeroSize } from "./engines/types";

type Send = (m: Exclude<HeroMsg, { t: "init" }>) => void;

export function startHero(slot: HTMLElement, hud: HTMLElement, button: HTMLButtonElement) {
  const ac = new AbortController(), sig = { signal: ac.signal }, passive = { signal: ac.signal, passive: true } as const;
  const stops: (() => void)[] = [() => ac.abort()];
  let dead = false, b1 = 0;

  const b0 = later(() => { b1 = later(() => { if (!dead) hero(); }); });

  function hero() {
    let c = freshCanvas(slot);
    const fr = slot.closest<HTMLElement>(".hero-frame")!, WIDE = matchMedia("(min-width: 1280px) and (pointer: fine)");
    const GLY = [...HERO_GLY], MONO = css("--mono") || "monospace", SANS = css("--sans") || "sans-serif";
    const scratch = (w: number, h: number) => { const k = document.createElement("canvas"); k.width = w; k.height = h; return k; };

    // ---------------- font work stays on the page: the mark as cell masks, and the glyph atlas ----------------
    function buildLetters(cw: number, chh: number): HeroLetters {
      // cell-shaped supersampling so the letters keep their proportions in non-square cells
      const lr = Math.max(6, Math.round(74 / chh)), lc = Math.max(6, Math.round((lr * chh * 0.62) / cw)), PW = 6, PH = 10;
      const k = scratch(lc * PW, lr * PH), x = k.getContext("2d", { willReadFrequently: true })!;
      // each glyph of the mark is scaled to fill 66% of the box by its own ink, then centred,
      // so the slash's descender and the letters' cap height never clip
      const out: Record<string, Float32Array> = {};
      for (const ch of FACE_GLYPHS) {
        x.clearRect(0, 0, k.width, k.height); x.fillStyle = "#fff";
        x.font = `500 100px ${SANS}`; x.textAlign = "center"; x.textBaseline = "alphabetic";
        const mt = x.measureText(ch), ink = (mt.actualBoundingBoxAscent || 70) + (mt.actualBoundingBoxDescent || 0);
        const size = (100 * k.height * 0.66) / ink, asc = ((mt.actualBoundingBoxAscent || 70) * size) / 100;
        x.font = `500 ${size}px ${SANS}`;
        x.fillText(ch, k.width / 2, (k.height - (ink * size) / 100) / 2 + asc);
        const px = x.getImageData(0, 0, k.width, k.height).data, m = new Float32Array(lc * lr);
        for (let j = 0; j < lr; j++) for (let i = 0; i < lc; i++) {
          let s = 0; for (let v = 0; v < PH; v++) for (let u = 0; u < PW; u++) s += px[((j * PH + v) * k.width + i * PW + u) * 4 + 3];
          m[j * lc + i] = s / (PW * PH * 255);
        }
        out[ch] = m;
      }
      return { m: out, lc, lr };
    }
    // white glyph strip, one cell per glyph, at the given device scale
    function atlas(fs: number, cw: number, chh: number, scale: number): HeroAtlas {
      const gw = Math.ceil(cw * scale), gh = Math.ceil(chh * scale);
      const k = scratch(gw * GLY.length, gh), x = k.getContext("2d", { willReadFrequently: true })!;
      x.fillStyle = "#fff"; x.textBaseline = "middle"; x.textAlign = "center";
      x.font = `${fs * scale}px ${MONO}`;
      GLY.forEach((g, i) => { if (i) x.fillText(g, i * gw + gw / 2, gh / 2 + scale * 0.3); });
      return { w: k.width, h: k.height, data: new Uint8Array(x.getImageData(0, 0, k.width, k.height).data.buffer) };
    }

    // ---------------- engine: worker first, then this thread, then 2D ----------------
    let send: Send = () => {}, kind: "gl" | "2d" = "gl", sentA = "", sentL = "", sentS = "", gen = 0, vis = false, wk: Worker | null = null;
    const live = () => { slot.classList.add("live"); };       // the still fades out while the cube decodes in
    const active = () => vis && !document.hidden;
    const up = () => { hud.style.visibility = "hidden"; };            // the engine draws the readout from here on
    function measure(reveal: boolean) {
      const d = Math.min(devicePixelRatio || 1, 2) * zoomOf(c), w = c.clientWidth, h = c.clientHeight;   // the canvas is drawn zoomed on wide screens
      if (!w || !h) return;
      const fs = w < 600 ? 7 : 9, cw = fs * 0.62, chh = fs * 1.05, big = fr.classList.contains("big") && WIDE.matches;
      const sc = kind === "2d" ? d : 2 * d, ak = fs + ":" + sc + ":" + gen, lk = fs + ":" + gen, sk = [w, h, d, fs, big, ak].join();
      if (sk === sentS && !reveal) return;                          // nothing changed since the last message
      const m: HeroSize = { t: "size", w, h, d, fs, big, reveal: !!reveal };
      if (ak !== sentA) m.atlas = atlas(fs, cw, chh, sc);
      if (lk !== sentL) m.letters = buildLetters(cw, chh);
      sentS = sk; sentA = ak; sentL = lk;
      send(m);
    }
    const kick = () => { sentS = sentA = sentL = ""; measure(false); send({ t: "run", on: active() }); };
    let roq = 0;
    const ro = new ResizeObserver(() => { if (!roq) roq = requestAnimationFrame(() => { roq = 0; measure(false); }); });
    const vio = new IntersectionObserver((es) => { vis = es[es.length - 1].isIntersecting; send({ t: "run", on: active() }); }, { threshold: 0.15 });
    const fresh = () => { c = freshCanvas(slot); ro.disconnect(); ro.observe(c); vio.disconnect(); vio.observe(c); };
    const opts = () => ({ gly: HERO_GLY, mark: FACE_GLYPHS, hud: HUD_NAME, rm: RM, frame: FRAME, pal: themeNumbers("--cube") });

    async function mainThread() {
      const { heroEngine } = await import("./engines/hero");
      if (dead) return;
      const make = heroEngine(self, false);
      const o = { ...opts(), scratch, live, lost: () => { fresh(); void mainThread(); } };
      let api: HeroApi | null = null;
      try { api = make(c, { ...o, gl: true }); } catch (e) { console.warn("hero:", e); }
      if (!api) { fresh(); try { api = make(c, { ...o, gl: false }); } catch (e) { console.warn("hero 2d:", e); } }
      if (!api) { send = () => {}; return; }
      const a = api;
      kind = a.kind; up();
      send = (m) => { if (m.t === "size") a.size(m); else if (m.t === "ptr") a.ptr(m.x, m.y); else if (m.t === "look") a.look(m.pal); else if (m.t === "run") a.run(m.on); };
      kick();
    }
    function boot() {
      kind = "gl";
      if ("transferControlToOffscreen" in c && typeof Worker !== "undefined") {
        try {
          const w = new Worker(new URL("./workers/hero.worker.ts", import.meta.url), { type: "module" });
          const off = c.transferControlToOffscreen();
          let ok: boolean | null = false;
          const bail = () => { if (ok === null) return; ok = null; w.terminate(); wk = null; send = () => {}; fresh(); void mainThread(); };
          w.onmessage = (e: MessageEvent<EngineReply>) => {
            const m = e.data;
            if (m.t === "ok") { ok = true; up(); }
            else if (m.t === "live") live();
            else if (m.t === "fail") { console.warn("hero worker:", m.why); bail(); }
            else if (m.t === "lost" && ok !== null) { ok = null; w.terminate(); fresh(); boot(); kick(); }
          };
          w.onerror = (e) => { e.preventDefault(); console.warn("hero worker:", e.message); if (!ok) bail(); };
          w.postMessage({ t: "init", canvas: off, ...opts() } satisfies HeroMsg, [off]);
          send = (m) => { if (ok !== null) w.postMessage(m, m.t === "size" && m.atlas ? [m.atlas.data.buffer] : []); };
          wk = w;
          return;
        } catch (e) { console.warn("hero: no worker", e); fresh(); }
      }
      send = () => {};
      void mainThread();
    }
    boot();
    ro.observe(c); vio.observe(c);
    kick();
    document.fonts?.ready.then(() => { if (dead) return; gen++; measure(false); });   // the real faces replace the fallback ones in the masks and the atlas
    document.addEventListener("visibilitychange", () => send({ t: "run", on: active() }), sig);
    stops.push(onTheme(() => send({ t: "look", pal: themeNumbers("--cube") })));
    stops.push(() => { ro.disconnect(); vio.disconnect(); send({ t: "run", on: false }); wk?.terminate(); send = () => {}; slot.classList.remove("live"); });
    if (!RM) {
      let px = 0, py = 0, pq = 0, r: DOMRect | null = null, re = -1;
      fr.addEventListener("pointermove", (e) => {
        px = e.clientX; py = e.clientY;
        if (!pq) pq = requestAnimationFrame(() => {
          pq = 0;
          if (re !== epoch() || !r) { re = epoch(); r = c.getBoundingClientRect(); }
          send({ t: "ptr", x: (px - r.left) / r.width - 0.5, y: (py - r.top) / r.height - 0.5 });
        });
      }, passive);
      fr.addEventListener("pointerleave", () => { cancelAnimationFrame(pq); pq = 0; send({ t: "ptr", x: 0, y: 0 }); }, passive);
    }
    const expand = (on: boolean) => {
      flip(fr, () => { fr.classList.toggle("big", on); });
      button.setAttribute("aria-pressed", String(on)); button.setAttribute("aria-label", on ? "collapse hero" : "expand hero");
      measure(true);                                              // one resize, and the grid decodes in again at the new size
    };
    button.addEventListener("click", () => expand(!fr.classList.contains("big")), sig);
    fr.addEventListener("keydown", (e) => { if (e.key === "Escape" && fr.classList.contains("big")) { expand(false); button.focus(); } }, sig);
    WIDE.addEventListener("change", () => { if (!WIDE.matches && fr.classList.contains("big")) expand(false); }, sig);
  }

  return () => { dead = true; cancelAnimationFrame(b0); cancelAnimationFrame(b1); stops.forEach((f) => f()); };
}
