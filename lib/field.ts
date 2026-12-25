// Starts the background board in its canvas slot: a module worker on an OffscreenCanvas first,
// the same engine on this thread when that is missing, and a 2D glyph field without WebGL2.
// The page only forwards size, scroll, pointer and theme; it does nothing per frame.
import { LOWP, RM, freshCanvas, later, onResize } from "./dom";
import { onTheme, themeNumbers } from "./theme";
import type { EngineReply, FieldApi, FieldLook, FieldMsg, FieldStill } from "./engines/types";

type Send = (m: FieldMsg) => void;

const lookNow = (): FieldLook => ({ pal: themeNumbers("--board").map((v) => v / 255), bg: themeNumbers("--bg-rgb").map((v) => v / 255), sig: 1 });

/** the cells of the still on screen (the same three sizes as .bg-still in globals.css) */
async function stillCells(): Promise<FieldStill | null> {
  try {
    const r = await fetch(`/board/cells-${innerWidth > 1536 ? "l" : innerWidth > 560 ? "m" : "s"}.gz`);
    if (!r.ok || !r.body) return null;
    const b = new Uint8Array(await new Response(r.body.pipeThrough(new DecompressionStream("gzip"))).arrayBuffer());
    const w = b[0] + b[1] * 256, h = b[2] + b[3] * 256, n = w * h, data = new Uint8Array(n * 4);
    if (b.length !== 4 + n * 3) return null;
    for (let i = 0; i < n; i++) for (let k = 0; k < 3; k++) data[i * 4 + k] = b[4 + k * n + i];
    return { w, h, data };
  } catch { return null; }
}

export function startField(slot: HTMLElement) {
  const ac = new AbortController(), on = { signal: ac.signal, passive: true } as const;
  const stops: (() => void)[] = [() => ac.abort()];
  let dead = false, gl = false, sent = false, send: Send | null = null;

  // the board opens with small shaders that set the still's own cells in motion, so it can start with the
  // first paint; the engine compiles the long ones after that
  const cells = RM ? Promise.resolve(null) : stillCells();
  const boot = later(async () => {
    if (dead) return;
    const live = () => slot.classList.add("live");                // the still under the canvas fades out as the board fades in
    let cv = freshCanvas(slot);
    const dims = () => ({ w: cv.clientWidth || innerWidth, h: cv.clientHeight || innerHeight, dpr: LOWP ? 1 : Math.min(2, devicePixelRatio || 1) });
    // the board is pixel art whose every bit is a whole number of device pixels (round(dpr)), so the
    // GL engine renders one texel per bit and the canvas is scaled up without smoothing: the same
    // picture for a quarter of the shading on a 2x screen
    const glDims = () => { const d = dims(), bit = Math.max(1, Math.round(d.dpr)); return { ...d, dpr: d.dpr / bit }; };
    const crisp = () => cv.classList.add("px");

    async function mainThread() {
      let api: FieldApi | null = null;
      try {
        const { circuitEngine } = await import("./engines/circuit");
        if (dead) return;
        api = circuitEngine(self, false)(cv, live);
      } catch (e) { console.warn("field:", e); }
      if (dead) return;
      if (!api) {
        cv = freshCanvas(slot);
        const { legacyField } = await import("./engines/legacy-field");
        live();
        if (!dead) stops.push(legacyField(cv, { lowp: LOWP, rm: RM, onResize, pal: themeNumbers("--cube") }));
        return;
      }
      const a = api;
      cv.addEventListener("webglcontextlost", (e) => { e.preventDefault(); a.lost(); }, { signal: ac.signal });
      cv.addEventListener("webglcontextrestored", () => { a.restore(); const d = glDims(); a.resize(d.w, d.h, d.dpr); a.start(); }, { signal: ac.signal });
      a.look({ ...lookNow(), rm: RM, lowp: LOWP });
      crisp(); gl = true;
      const d = glDims(); a.resize(d.w, d.h, d.dpr); a.scroll(scrollY); a.start();
      stops.push(() => a.stop());
      if (sent) a.still(null);
      send = (m) => {
        if (m.t === "size") a.resize(m.w, m.h, m.dpr); else if (m.t === "scroll") a.scroll(m.y); else if (m.t === "ptr") a.pointer(m.x, m.y);
        else if (m.t === "clk") a.click(m.x, m.y); else if (m.t === "look") a.look(m); else if (m.t === "still") a.still(m.still); else if (m.t === "park") { if (m.on) a.stop(); else a.start(); }
      };
    }

    // the board renders off the main thread when the browser can hand a canvas to a worker
    if ("transferControlToOffscreen" in cv && typeof Worker !== "undefined") {
      try {
        const wk = new Worker(new URL("./workers/circuit.worker.ts", import.meta.url), { type: "module" });
        const off = cv.transferControlToOffscreen();
        crisp(); gl = true;
        let ok: boolean | null = false;
        const bail = () => { if (ok === null) return; ok = null; gl = false; wk.terminate(); cv = freshCanvas(slot); void mainThread(); };
        wk.onmessage = (e: MessageEvent<EngineReply>) => { if (e.data.t === "ok") ok = true; else if (e.data.t === "live") live(); else if (e.data.t === "fail") { console.warn("field worker:", e.data.why); bail(); } };
        wk.onerror = (e) => { e.preventDefault(); if (!ok) bail(); };
        wk.postMessage({ t: "init", canvas: off, ...glDims(), y: scrollY, ...lookNow(), rm: RM, lowp: LOWP } satisfies FieldMsg, [off]);
        send = (m) => { if (ok !== null) wk.postMessage(m); };
        stops.push(() => { ok = null; wk.terminate(); });
      } catch (e) { console.warn("field: no worker", e); cv = freshCanvas(slot); void mainThread(); }
    } else void mainThread();

    // a fallback engine that replaces this one later starts without it, and compiles at once
    void cells.then((still) => { sent = true; send?.({ t: "still", still }); });
    const post: Send = (m) => send?.(m);
    stops.push(onResize(() => post({ t: "size", ...(gl ? glDims() : dims()) })));
    let sq = 0;                                                     // one scroll message per frame, not per event
    addEventListener("scroll", () => { if (!sq) sq = requestAnimationFrame(() => { sq = 0; post({ t: "scroll", y: scrollY }); }); }, on);
    if (!RM) {
      let px = -1e4, py = -1e4, pq = 0;
      addEventListener("pointermove", (e) => { px = e.clientX; py = e.clientY; if (!pq) pq = requestAnimationFrame(() => { pq = 0; post({ t: "ptr", x: px, y: py }); }); }, on);
      document.addEventListener("pointerleave", () => post({ t: "ptr", x: -1e4, y: -1e4 }), on);
      addEventListener("pointerdown", (e) => post({ t: "clk", x: e.clientX, y: e.clientY }), on);
    }
    document.addEventListener("visibilitychange", () => post({ t: "park", on: document.hidden }), on);
    stops.push(onTheme(() => post({ t: "look", ...lookNow() })));
  });

  return () => { dead = true; cancelAnimationFrame(boot); slot.classList.remove("live"); stops.forEach((f) => f()); };
}
