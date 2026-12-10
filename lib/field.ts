// Starts the background board in its canvas slot: a module worker on an OffscreenCanvas first,
// the same engine on this thread when that is missing, and a 2D glyph field without WebGL2.
// The page only forwards size, scroll, pointer and theme; it does nothing per frame.
import { LOWP, RM, freshCanvas, later, onResize } from "./dom";
import { mintRGB, onTheme } from "./theme";
import type { EngineReply, FieldApi, FieldLook, FieldMsg } from "./engines/types";

type Send = (m: FieldMsg) => void;

const lookNow = (): FieldLook => ({ acc: mintRGB().split(",").map((v) => +v / 255), sig: 1 });

export function startField(slot: HTMLElement) {
  const ac = new AbortController(), on = { signal: ac.signal, passive: true } as const;
  const stops: (() => void)[] = [() => ac.abort()];
  let dead = false, send: Send | null = null;

  const boot = later(() => {
    if (dead) return;
    let cv = freshCanvas(slot);
    const dims = () => ({ w: cv.clientWidth || innerWidth, h: cv.clientHeight || innerHeight, dpr: LOWP ? 1 : Math.min(2, devicePixelRatio || 1) });

    async function mainThread() {
      let api: FieldApi | null = null;
      try {
        const { circuitEngine } = await import("./engines/circuit");
        if (dead) return;
        api = circuitEngine(self, false)(cv);
      } catch (e) { console.warn("field:", e); }
      if (dead) return;
      if (!api) {
        cv = freshCanvas(slot);
        const { legacyField } = await import("./engines/legacy-field");
        if (!dead) stops.push(legacyField(cv, { lowp: LOWP, rm: RM, onResize }));
        return;
      }
      const a = api;
      cv.addEventListener("webglcontextlost", (e) => { e.preventDefault(); a.lost(); }, { signal: ac.signal });
      cv.addEventListener("webglcontextrestored", () => { a.restore(); const d = dims(); a.resize(d.w, d.h, d.dpr); a.start(); }, { signal: ac.signal });
      a.look({ ...lookNow(), rm: RM, lowp: LOWP });
      const d = dims(); a.resize(d.w, d.h, d.dpr); a.scroll(scrollY); a.start();
      stops.push(() => a.stop());
      send = (m) => {
        if (m.t === "size") a.resize(m.w, m.h, m.dpr); else if (m.t === "scroll") a.scroll(m.y); else if (m.t === "ptr") a.pointer(m.x, m.y);
        else if (m.t === "clk") a.click(m.x, m.y); else if (m.t === "look") a.look(m); else if (m.t === "park") { if (m.on) a.stop(); else a.start(); }
      };
    }

    // the board renders off the main thread when the browser can hand a canvas to a worker
    if ("transferControlToOffscreen" in cv && typeof Worker !== "undefined") {
      try {
        const wk = new Worker(new URL("./workers/circuit.worker.ts", import.meta.url), { type: "module" });
        const off = cv.transferControlToOffscreen();
        let ok: boolean | null = false;
        const bail = () => { if (ok === null) return; ok = null; wk.terminate(); cv = freshCanvas(slot); void mainThread(); };
        wk.onmessage = (e: MessageEvent<EngineReply>) => { if (e.data.t === "ok") ok = true; else if (e.data.t === "fail") { console.warn("field worker:", e.data.why); bail(); } };
        wk.onerror = (e) => { e.preventDefault(); if (!ok) bail(); };
        wk.postMessage({ t: "init", canvas: off, ...dims(), y: scrollY, ...lookNow(), rm: RM, lowp: LOWP } satisfies FieldMsg, [off]);
        send = (m) => { if (ok !== null) wk.postMessage(m); };
        stops.push(() => { ok = null; wk.terminate(); });
      } catch (e) { console.warn("field: no worker", e); cv = freshCanvas(slot); void mainThread(); }
    } else void mainThread();

    const post: Send = (m) => send?.(m);
    stops.push(onResize(() => post({ t: "size", ...dims() })));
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

  return () => { dead = true; cancelAnimationFrame(boot); stops.forEach((f) => f()); };
}
