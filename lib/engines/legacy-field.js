// The 2D fallback, kept as plain JavaScript; typed in legacy-field.d.ts.
/* fallback without WebGL2: the drifting glyph field on canvas 2D, 30 fps */
export function legacyField(c, { lowp: LOWP, rm: RM, onResize }) {
  // the original glyph set, plus box-drawing, blocks, katakana, math and hex
  const GL = " ..··'::;~=<>x*▒▓█/\\|-+◆" + "░▒▓▖▗▘▝▚▞┼╳╱╲┤├┬┴─│◇◈○●□■▫▪◦∙∴∵≡≈∆∇λΣπΩ¤§¦" + "ｱｲｳｴｵｶｷｸｹｺｻｼｽｾｿﾀﾁﾂﾃﾄﾅﾆﾇﾈﾉ" + "0123456789ABCDEF#%&@$?!";
  const G = [...GL], NG = G.length;
  const DENS = 1 / 300, CAP = 720;
  const FONT = '12px ui-monospace, "Cascadia Code", Consolas, monospace';
  // the cube's seven colours, thrown as grey, grey flash, signal and the rare accents
  const PAL = Array.from({ length: 7 }, (_, i) => o.pal.slice(i * 3, i * 3 + 3).map((v) => Math.round(v * (i < 2 ? 0.6 + i * 0.25 : 0.9))));
  const CELL = 16, BASE = 12, PADX = 2, ACOLS = 16, AROWS = Math.ceil(NG / ACOLS);
  const rnd = (lo, hi) => lo + Math.random() * (hi - lo);
  let w = 0, h = 0, d = 1, n = 0;

  // white glyph atlas at device resolution, shared by both renderers
  function atlas(scale) {
    const c = document.createElement("canvas");
    c.width = ACOLS * CELL * scale; c.height = AROWS * CELL * scale;
    const x = c.getContext("2d"); x.scale(scale, scale); x.font = FONT; x.fillStyle = "#fff";
    G.forEach((g, i) => x.fillText(g, (i % ACOLS) * CELL + PADX, ((i / ACOLS) | 0) * CELL + BASE));
    return c;
  }
  // per-particle constants: x0 y0 vx vy | alpha tint switchRate seed
  function seedData() {
    const f = new Float32Array(n * 8);
    for (let i = 0; i < n; i++) {
      const r = Math.random();
      const tint = r < 0.06 ? 2 : r < 0.075 ? 3 : r < 0.085 ? 4 : r < 0.092 ? 5 : r < 0.099 ? 6 : 0;
      f.set([rnd(0, w), rnd(0, h), rnd(-6, 6), rnd(-2.5, 2.5), rnd(0.25, 0.9), tint, rnd(0.08, 0.9), rnd(0, 1000)], i * 8);
    }
    return f;
  }
  const count = () => Math.min(CAP, Math.round(w * h * DENS));

  {
    const a = c.getContext("2d");
    let P = [], A = null, last = 0;
    const glyph = () => (Math.random() * NG) | 0;
    function resize() {
      d = LOWP ? 1 : Math.min(2, devicePixelRatio || 1); w = c.clientWidth; h = c.clientHeight;
      c.width = Math.round(w * d); c.height = Math.round(h * d); a.setTransform(d, 0, 0, d, 0, 0);
      A = atlas(d); n = count();
      const f = seedData();
      P = Array.from({ length: n }, (_, i) => { const o = i * 8; return { x: f[o], y: f[o + 1], vx: f[o + 2], vy: f[o + 3], a: f[o + 4], t: f[o + 5], sw: f[o + 6], c: glyph(), sc: 0, fl: 0 }; });
      draw();
    }
    // tinted copies of the atlas, so each glyph is one drawImage
    let tinted = [];
    function tint() {
      tinted = PAL.map(([r, g, b]) => { const k = document.createElement("canvas"); k.width = A.width; k.height = A.height; const x = k.getContext("2d"); x.drawImage(A, 0, 0); x.globalCompositeOperation = "source-in"; x.fillStyle = `rgb(${r},${g},${b})`; x.fillRect(0, 0, k.width, k.height); return k; });
    }
    function draw() {
      if (!tinted.length || tinted[0].width !== A.width) tint();
      a.clearRect(0, 0, w, h);
      const s = CELL * d;
      for (const p of P) {
        const ti = p.t === 0 && p.fl > 0 ? 1 : p.t;
        a.globalAlpha = Math.min(1, p.a + p.fl);
        a.drawImage(tinted[ti], (p.c % ACOLS) * s, ((p.c / ACOLS) | 0) * s, s, s, p.x - PADX, p.y - BASE, CELL, CELL);
      }
      a.globalAlpha = 1;
    }
    let dead = false;
    function tick(ms) {
      if (dead) return;
      requestAnimationFrame(tick);
      if (ms - last < 33) return;                                     // 30 fps is plenty for slow drift
      const dt = Math.min(0.1, (ms - last) / 1000); last = ms;
      for (const p of P) {
        p.x += p.vx * dt; p.y += p.vy * dt;
        if (p.x < -24) p.x = w + 24; else if (p.x > w + 24) p.x = -24;
        if (p.y < -24) p.y = h + 24; else if (p.y > h + 24) p.y = -24;
        if (p.sc > 0) { p.sc--; p.c = glyph(); if (!p.sc) p.fl = 0.35; }
        else if (Math.random() < p.sw * dt) { if (Math.random() < 0.18) p.sc = 2 + ((Math.random() * 4) | 0); else p.c = glyph(); }
        if (p.fl > 0) p.fl = Math.max(0, p.fl - dt * 1.2);
      }
      draw();
    }
    const off = onResize(resize); resize();
    if (!RM) requestAnimationFrame(tick);
    return () => { dead = true; off(); };
  }
}
