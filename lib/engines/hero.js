// A dense WebGL2 engine, kept as plain JavaScript; its public surface is typed in hero.d.ts.
/* ---------------- hero: the xcyOS glass cube, in ASCII ----------------
   The logo is a glass cube seen corner-on: a hexagon, a Y of front edges, the three back
   edges showing through, oil-slick swirls on the faces and K / Z / slash floating on them.
   Each frame one ray per character cell is cast against the cube (≈4k cells, a fraction of a
   millisecond), the result is packed into a cols×rows texture and the GPU draws every glyph in
   one instanced call. Like the background board, the whole engine runs in a worker on an
   OffscreenCanvas, so the page's main thread does nothing per frame; the page only measures,
   rasterises the font-dependent bits (letter masks, glyph atlas) and forwards the pointer.
   The HUD readout is the grid's first row, so even that never touches the DOM.
   Without worker canvases it runs here; without WebGL2 the same grid is drawn as 2D blits. */
export function heroEngine(G, worker) {
  // make(canvas, o) → engine. o: { gly, mark (the letters of the faces), hud (the name in the readout), gl (try WebGL2, else 2D), rm, frame (min ms between frames),
  // pal: seven colours, 0..255, lost(), scratch(w, h) → 2D canvas (2D fallback only) }
  function make(c, o) {
    const GLY = [...o.gly];
    const GI = Object.fromEntries(GLY.map((g, i) => [g, i]));
    const SCR = [..."▒▓oxcy0OXCY/·:=+◆"].map((g) => GI[g]);
    // palette: 0 grey, 1 white, 2 signal (mint/amber), 3 amber, 4 ice blue, 5 rose, 6 violet
    let flat = o.pal;
    const PAL = () => Array.from({ length: 7 }, (_, i) => flat.slice(i * 3, i * 3 + 3));
    let W = 0, H = 0, d = 1, fs, cw, chh, cols = 0, rows = 0, ox, oy, S, grid = null, seeds, revealAt, letters = null, atl = null;
    // the first frame is the page's still of the cube (scripts/stills.mjs), taken this far into the clock
    const LEAD = 3000;
    let t0 = 0, begun = false;
    // expanded mode (widescreen): taller canvas, bigger cube, an outer lattice, an orbit ring and a hex field
    let big = false, CC = 0, CR = 0, revealBase = 0, hex = [], lastT = 0;

    // ---------------- layout: the page measures, the engine lays the grid out ----------------
    function layout(m) {
      if (!grid) t0 = performance.now() - LEAD;                       // the clock starts when the cube can be drawn
      W = m.w; H = m.h; d = m.d; fs = m.fs; cw = fs * 0.62; chh = fs * 1.05; big = m.big;
      if (m.letters) letters = m.letters;
      if (m.atlas) atl = m.atlas;
      const cubeH = big ? Math.min(H - 190, 420) : 284;               // the cube's own band; the hex field fills the rest
      // row 0 is the HUD line, just above the scene; the scene keeps its place 20px from the top
      cols = Math.max(1, Math.floor(W / cw)); rows = Math.max(1, Math.floor((big ? H - 26 : 284) / chh)) + 1;
      ox = (W - cols * cw) / 2; oy = 20 - chh;
      const RH = cubeH / chh; CC = cols / 2; CR = RH / 2 + 1;
      S = Math.min((RH * chh) / 3.55, (cols * cw) / 3.4);            // px per cube unit; hexagon height ≈ 3.27 units
      grid = new Uint8Array(cols * rows * 4);
      seeds = new Float32Array(cols * rows).map(() => Math.random());
      revealAt = new Float32Array(cols * rows).map(() => revealBase + Math.random() * 0.9);
      if (big && hex.length === 0) hex = Array.from({ length: 58 }, () => spawn(true));
      if (!big) hex = [];
    }

    // ---------------- motion ----------------
    // the logo pose is a cube seen down its (1,1,1) diagonal; every 9 s it makes a half turn,
    // which lands the K / Z faces back where the mark has them
    const ISO_P = -Math.atan(1 / Math.SQRT2), ISO_Y = Math.PI / 4;
    const ease = (x) => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2);
    let pmx = 0, pmy = 0, tmx = 0, tmy = 0;
    function pose(t) {
      pmx += (tmx - pmx) * 0.06; pmy += (tmy - pmy) * 0.06;
      const P = 9, ph = t % P, k = Math.floor(t / P);
      const spin = ph < 5.6 ? 0 : ph < 7.6 ? ease((ph - 5.6) / 2) : 1;
      const yaw = ISO_Y + (k + spin) * Math.PI + 0.09 * Math.sin(t * 0.8) + pmx * 0.5;
      const pitch = ISO_P + 0.05 * Math.sin(t * 0.6) - 0.22 * Math.sin(spin * Math.PI) + pmy * 0.35;
      return [yaw, pitch];
    }
    // rotation cube→view: R = Rx(pitch) · Ry(yaw)
    function matrix(yaw, pitch) {
      const cy = Math.cos(yaw), sy = Math.sin(yaw), cp = Math.cos(pitch), sp = Math.sin(pitch);
      return [cy, 0, sy, sp * sy, cp, -sp * cy, -cp * sy, sp, cp * cy];
    }

    // ---------------- raster ----------------
    const put = (k, g, a, col) => { const o = k * 4; grid[o] = g; grid[o + 1] = a; grid[o + 2] = col; };
    // the 12 edges: [vertex a, vertex b, face normal 1, face normal 2]
    const EDGES = [];
    for (let ax = 0; ax < 3; ax++) for (const sb of [-1, 1]) for (const sc of [-1, 1]) {
      const b = (ax + 1) % 3, cx = (ax + 2) % 3, A = [0, 0, 0], B = [0, 0, 0], n1 = [0, 0, 0], n2 = [0, 0, 0];
      A[ax] = -1; B[ax] = 1; A[b] = B[b] = sb; A[cx] = B[cx] = sc; n1[b] = sb; n2[cx] = sc;
      EDGES.push([A, B, n1, n2]);
    }
    const mul = (R, v) => [R[0] * v[0] + R[1] * v[1] + R[2] * v[2], R[3] * v[0] + R[4] * v[1] + R[5] * v[2], R[6] * v[0] + R[7] * v[1] + R[8] * v[2]];
    // ascii line: pick the glyph from the slope and where the line crosses the cell
    function line(gx0, gy0, gx1, gy1, front, t, phase) {
      const dx = gx1 - gx0, dy = gy1 - gy0, n = Math.max(1, Math.round(Math.max(Math.abs(dx), Math.abs(dy))));   // one cell per step along the major axis
      const ang = Math.abs(Math.atan2(dy * chh, dx * cw)) * 57.3, a = ang > 90 ? 180 - ang : ang;
      const diag = dx * dy > 0 ? GI["\\"] : GI["/"];
      for (let s = 0; s <= n; s++) {
        const u = s / n, gx = gx0 + dx * u, gy = gy0 + dy * u, i = gx | 0, j = gy | 0;
        if (i < 0 || j < 0 || i >= cols || j >= rows) continue;
        const k = j * cols + i;
        if (!front && grid[k * 4 + 3] === 2) continue;             // a front edge already owns this cell
        let g;
        if (a < 38) { const fy = gy - j; g = fy < 0.34 ? GI["‾"] : fy < 0.7 ? GI["-"] : GI["_"]; }
        else if (a > 72) g = GI["│"];
        else g = diag;
        if (front) {
          const glow = Math.pow(Math.max(0, Math.sin(u * 3.2 - t * 2.2 + phase)), 24);
          put(k, g, 215 + glow * 40, glow > 0.35 ? 2 : 1);
          grid[k * 4 + 3] = 2;
        } else { put(k, g, 105, 0); grid[k * 4 + 3] = 1; }
      }
    }
    // ---------------- expanded layers ----------------
    // a dim segment that only fills empty cells (glyph from the slope, like the cube edges)
    function seg(gx0, gy0, gx1, gy1, al, col) {
      const dx = gx1 - gx0, dy = gy1 - gy0, n = Math.max(1, Math.round(Math.max(Math.abs(dx), Math.abs(dy))));
      const ang = Math.abs(Math.atan2(dy * chh, dx * cw)) * 57.3, a = ang > 90 ? 180 - ang : ang;
      const g = a < 38 ? GI["-"] : a > 72 ? GI["│"] : dx * dy > 0 ? GI["\\"] : GI["/"];
      for (let s = 0; s <= n; s++) {
        const u = s / n, i = (gx0 + dx * u) | 0, j = (gy0 + dy * u) | 0;
        if (i < 0 || j < 0 || i >= cols || j >= rows) continue;
        const k = j * cols + i; if (grid[k * 4]) continue;
        put(k, (s & 1) && a < 38 ? GI["·"] : g, al, col); grid[k * 4 + 3] = 1;
      }
    }
    // outer lattice: a larger cube turning the other way, with amber vertex marks
    function lattice(t, yaw) {
      const R2 = matrix(-yaw * 0.35 - t * 0.11, ISO_P * 0.55 + 0.12 * Math.sin(t * 0.13)), sc = 1.72;
      const Q = (v) => { const p = mul(R2, [v[0] * sc, v[1] * sc, v[2] * sc]); return [CC + (p[0] * S) / cw, CR - (p[1] * S) / chh, p[2]]; };
      for (const [A, B] of EDGES) { const a = Q(A), b = Q(B), z = (a[2] + b[2]) / 2; seg(a[0], a[1], b[0], b[1], z < 0 ? 92 : 46, 2); }
      for (const sx of [-1, 1]) for (const sy of [-1, 1]) for (const sz of [-1, 1]) {
        const p = Q([sx, sy, sz]), i = p[0] | 0, j = p[1] | 0;
        if (i >= 0 && j >= 0 && i < cols && j < rows) put(j * cols + i, GI["◆"], p[2] < 0 ? 200 : 90, 3);
      }
    }
    // orbit ring in the cube's equator, behind the glass where it passes behind
    function ring(t, R) {
      const n = 96, r = 2.45;
      for (let q = 0; q < n; q++) {
        const a = (q / n) * 6.283 + t * 0.35, p = mul(R, [r * Math.cos(a), 0.0, r * Math.sin(a)]);
        const i = (CC + (p[0] * S) / cw) | 0, j = (CR - (p[1] * S) / chh) | 0;
        if (i < 0 || j < 0 || i >= cols || j >= rows) continue;
        const k = j * cols + i, st = grid[k * 4 + 3];
        if (st === 2 || (p[2] > 0 && grid[k * 4])) continue;
        const pk = q % 12 === 0;
        put(k, pk ? GI["◆"] : GI["·"], (p[2] < 0 ? 210 : 95) * (pk ? 1 : 0.85), pk ? 2 : 0);
      }
    }
    // hex field: short strings drifting on a wide shell round the cube, fading in and out
    const HX = "0123456789ABCDEF", hx = (n) => Array.from({ length: n }, () => HX[(Math.random() * 16) | 0]).join("");
    const words = [() => "0x" + hx(4), () => "0x" + hx(8), () => hx(2) + " " + hx(2) + " " + hx(2) + " " + hx(2), () => "FFFF8" + hx(3), () => hx(4) + ":" + hx(4), () => hx(2), () => "0x" + hx(2) + "  " + hx(6)];
    function spawn(first) {
      const r = 1.95 + Math.random() * 1.6;
      return { th: Math.random() * 6.283, ph: (Math.random() * 2 - 1) * 1.15, r, w: (0.05 + Math.random() * 0.12) * (Math.random() < 0.5 ? -1 : 1),
        s: [...words[(Math.random() * words.length) | 0]()], age: first ? Math.random() * 6 : 0, life: 4 + Math.random() * 6,
        col: Math.random() < 0.18 ? 3 : Math.random() < 0.5 ? 2 : 0 };
    }
    function hexField(t) {
      const dt = Math.min(0.1, Math.max(0, t - lastT)); lastT = t;
      const quiet = Math.floor((H - 172 - oy) / chh), AX = Math.max(1, Math.min(2.8, (cols * cw) / 2 / S / 3.6)), yc = -((rows - 1 - (CR - 1) * 2) * chh) / S * 0.32;
      for (let n = 0; n < hex.length; n++) {
        let h = hex[n]; h.age += dt; h.th += h.w * dt;
        if (h.age > h.life) { h = hex[n] = spawn(false); }
        if (Math.random() < 0.04) { const q = (Math.random() * h.s.length) | 0; if (h.s[q] !== " " && h.s[q] !== "x" && h.s[q] !== ":") h.s[q] = HX[(Math.random() * 16) | 0]; }
        const cp = Math.cos(h.ph), x = h.r * cp * Math.cos(h.th) * AX, y = h.r * Math.sin(h.ph) * 0.95 + yc, z = h.r * cp * Math.sin(h.th);
        const env = Math.sin(Math.PI * Math.min(1, h.age / h.life)), depth = 0.45 + 0.55 * (1 - (z / h.r + 1) / 2);
        const al = 255 * Math.pow(env, 0.6) * depth;
        if (al < 18) continue;
        const gi = Math.round(CC + (x * S) / cw - h.s.length / 2), gj = Math.round(CR - (y * S) / chh);
        if (gj < 0 || gj >= rows) continue;
        if (gj >= quiet && Math.abs(gi + h.s.length / 2 - CC) * cw < 330) continue;   // keep the headline clear
        for (let q = 0; q < h.s.length; q++) {
          const g = GI[h.s[q]], i = gi + q; if (!g || i < 0 || i >= cols) continue;
          const k = gj * cols + i, st = grid[k * 4 + 3];
          if (st === 2 || (z > 0 && grid[k * 4])) continue;                // front edges always win; behind the glass, the glass wins
          put(k, g, al, h.col);
        }
      }
    }
    function raster(t) {
      const [yaw, pitch] = pose(t);
      const R = matrix(yaw, pitch);
      const dx = R[6], dy = R[7], dz = R[8];
      const ix = 1 / dx, iy = 1 / dy, iz = 1 / dz;
      const intro = Math.min(1, t / 1.4), swT = t * 0.3, hueT = t * 0.05;
      grid.fill(0);
      if (big) lattice(t, yaw);
      // 1 · glass faces: sparse grain + one oil-slick arc per face
      for (let j = 0; j < rows; j++) {
        const vy = -(j + 0.5 - CR) * chh / S;
        for (let i = 0; i < cols; i++) {
          const vx = (i + 0.5 - CC) * cw / S, k = j * cols + i;
          const ox_ = R[0] * vx + R[3] * vy - R[6] * 6, oy_ = R[1] * vx + R[4] * vy - R[7] * 6, oz_ = R[2] * vx + R[5] * vy - R[8] * 6;
          const a1 = (-1 - ox_) * ix, a2 = (1 - ox_) * ix, b1 = (-1 - oy_) * iy, b2 = (1 - oy_) * iy, c1 = (-1 - oz_) * iz, c2 = (1 - oz_) * iz;
          const nx = a1 < a2 ? a1 : a2, ny = b1 < b2 ? b1 : b2, nz = c1 < c2 ? c1 : c2;
          const tn = nx > ny ? (nx > nz ? nx : nz) : ny > nz ? ny : nz;
          const fx = a1 > a2 ? a1 : a2, fy = b1 > b2 ? b1 : b2, fz = c1 > c2 ? c1 : c2;
          const tf = fx < fy ? (fx < fz ? fx : fz) : fy < fz ? fy : fz;
          if (!(tf > tn)) continue;
          const ax = ox_ + dx * tn, ay = oy_ + dy * tn, az = oz_ + dz * tn;
          const fa = tn === nx ? 0 : tn === ny ? 1 : 2;
          const fu = fa === 0 ? ay : ax, fv = fa === 2 ? ay : az;
          const s = seeds[k];
          const fres = 1 - Math.abs(fa === 0 ? R[6] : fa === 1 ? R[7] : R[8]);
          let g = 0, al = 0, col = 0;
          if (s < 0.05 + fres * 0.12) { g = s < 0.03 ? GI["·"] : GI["."]; al = 60 + fres * 70; }
          const fid = fa * 2 + ((fa === 0 ? ax : fa === 1 ? ay : az) > 0 ? 1 : 0);
          const cx = 0.28 * Math.sin(swT + fid * 1.9), cy = 0.28 * Math.cos(swT * 0.8 + fid * 1.3);
          const ex = fu - cx, ey = (fv - cy) * 1.5, r = Math.sqrt(ex * ex + ey * ey);
          const ang = Math.atan2(ey, ex), arc = 0.5 + 0.5 * Math.sin(ang * 1 + t * 0.6 + fid);   // the arc fades round the ellipse
          const band = Math.max(0, 1 - Math.abs(r - 0.66) / 0.12) * arc;
          if (band > 0.2) {
            g = band > 0.75 ? GI["="] : band > 0.45 ? GI["-"] : GI[":"]; al = 110 + band * 140;
            const h = (ang / 6.283 + 0.5 + hueT + fid * 0.17) % 1;
            col = h < 0.28 ? 3 : h < 0.46 ? 5 : h < 0.62 ? 6 : h < 0.85 ? 4 : 2;
          }
          if (g) put(k, g, al, col);
        }
      }
      // 2 · edges: back ones first (through the glass), then front ones over them
      const P = (v) => { const p = mul(R, v); return [CC + (p[0] * S) / cw, CR - (p[1] * S) / chh]; };
      const front = (n) => mul(R, n)[2] < 0;
      const E = EDGES.map(([A, B, n1, n2], e) => [P(A), P(B), front(n1) || front(n2), e]);
      for (const [a, b, f] of E) if (!f) line(a[0], a[1], b[0], b[1], false, t, 0);
      for (const [a, b, f, e] of E) if (f) line(a[0], a[1], b[0], b[1], true, t, e * 1.7);
      // 3 · K / Z / slash float on the faces that face us, each on a cleared patch of glass
      const L = letters, faces = [[0, 1, 0, "/"], [0, -1, 0, "/"], [1, 0, 0, o.mark[1]], [-1, 0, 0, o.mark[1]], [0, 0, 1, o.mark[0]], [0, 0, -1, o.mark[0]]];
      for (const [nx, ny, nz, ch] of faces) {
        const v = mul(R, [nx, ny, nz]);
        if (v[2] > -0.3) continue;
        const f = Math.min(1, (-v[2] - 0.3) / 0.3);
        const ci = Math.round(CC + (v[0] * 0.98 * S) / cw - L.lc / 2), cj = Math.round(CR - (v[1] * 0.98 * S) / chh - L.lr / 2);
        const m = L.m[ch];
        for (let j = -1; j <= L.lr; j++) for (let i = -1; i <= L.lc; i++) {
          const gi = ci + i, gj = cj + j;
          if (gi < 0 || gj < 0 || gi >= cols || gj >= rows) continue;
          const k = gj * cols + gi;
          if (grid[k * 4 + 3] === 2) continue;                          // never cut a front edge; back edges sit behind the letter
          const cov = i >= 0 && j >= 0 && i < L.lc && j < L.lr ? m[j * L.lc + i] : 0;
          if (cov < 0.2) { if (f > 0.5) grid[k * 4] = 0; continue; }    // halo: clear the glass around the letter
          put(k, cov > 0.62 ? GI["█"] : cov > 0.4 ? GI["▓"] : GI["▒"], (Math.min(1, cov * 1.25) * f * 245) | 0, 1);
        }
      }
      if (big) { ring(t, R); hexField(t); }
      // 4 · intro decode and a slow scan line over everything drawn
      const scan = (((t * 0.32) % 1.5) / 1.5) * rows * 1.5 - 2;
      for (let k = 0, n = cols * rows; k < n; k++) {
        const o = k * 4; if (!grid[o]) continue;
        const j = (k / cols) | 0, s = seeds[k];
        if (t < revealAt[k] + 0.45) { if (t < revealAt[k]) { grid[o] = 0; continue; } grid[o] = SCR[((s * 53 + t * 40) | 0) % SCR.length]; grid[o + 2] = 2; }
        else if (Math.abs(j - scan) < 0.8 && s < 0.55) { grid[o] = SCR[((s * 97 + t * 30) | 0) % SCR.length]; grid[o + 2] = 2; grid[o + 1] = Math.min(255, grid[o + 1] + 50); }
      if (intro < 1) grid[o + 1] = (grid[o + 1] * intro) | 0;
      }
      // 5 · the HUD readout owns row 0 (refreshed 7 times a second, like the DOM line it replaces)
      if (t - hudT > 0.14 || t < hudT) { hudT = t; hudS = `${o.hud} · YAW=${(((yaw * 180) / Math.PI) % 360).toFixed(1).padStart(5)}° · GLASS${big ? ` · LATTICE · HEX ${hex.length}` : ""}`; }
      grid.fill(0, 0, cols * 4);
      for (let i = 0, k = Math.max(0, Math.round((14 - ox) / cw)); i < hudS.length && k < cols; i++, k++) { const g = GI[hudS[i]]; if (g) put(k, g, 178 * intro, 2); }
    }
    let hudT = -1, hudS = "";

    // ---------------- renderers ----------------
    const prog = (gl, vs, fs) => {
      const sh = (type, src) => { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s)); return s; };
      const p = gl.createProgram(); gl.attachShader(p, sh(gl.VERTEX_SHADER, vs)); gl.attachShader(p, sh(gl.FRAGMENT_SHADER, fs)); gl.linkProgram(p);
      if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p));
      return p;
    };
    function makeGPU() {
      const gl = c.getContext("webgl2", { alpha: true, premultipliedAlpha: true, antialias: false, depth: false, stencil: false, powerPreference: "low-power" });
      if (!gl) return null;
      const VS = `#version 300 es
      uniform highp usampler2D uGrid; uniform vec2 uView, uCell, uOrigin; uniform int uCols; uniform float uN; uniform vec3 uPal[7];
      out vec2 vK; flat out float vG; out vec4 vC;
      const vec2 Q[6] = vec2[6](vec2(0,0), vec2(1,0), vec2(0,1), vec2(0,1), vec2(1,0), vec2(1,1));
      void main(){
        ivec2 ij = ivec2(gl_InstanceID % uCols, gl_InstanceID / uCols);
        uvec4 c = texelFetch(uGrid, ij, 0);
        if (c.r == 0u) { gl_Position = vec4(2.0, 2.0, 2.0, 1.0); return; }
        vec2 k = Q[gl_VertexID], p = uOrigin + (vec2(ij) + k) * uCell;
        gl_Position = vec4(p.x / uView.x * 2.0 - 1.0, 1.0 - p.y / uView.y * 2.0, 0.0, 1.0);
        vK = k; vG = float(c.r); vC = vec4(uPal[int(c.b)] / 255.0, float(c.g) / 255.0);
      }`;
      const FS = `#version 300 es
      precision mediump float;
      uniform sampler2D uAtlas; uniform float uN; uniform vec2 uHalf;
      in vec2 vK; flat in float vG; in vec4 vC; out vec4 o;
      void main(){ vec2 k = clamp(vK, uHalf, 1.0 - uHalf); float a = texture(uAtlas, vec2((vG + k.x) / uN, k.y)).a * vC.a; o = vec4(vC.rgb * a, a); }`;
      let p;
      try { p = prog(gl, VS, FS); } catch (err) { console.warn("hero: webgl2 failed, using 2d", err); return null; }
      const U = {}; ["uGrid", "uView", "uCell", "uOrigin", "uCols", "uN", "uPal", "uAtlas", "uHalf"].forEach((n) => (U[n] = gl.getUniformLocation(p, n)));
      const gridTex = gl.createTexture(), atlasTex = gl.createTexture();
      gl.bindVertexArray(gl.createVertexArray());
      gl.useProgram(p); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.clearColor(0, 0, 0, 0);
      gl.uniform1i(U.uGrid, 0); gl.uniform1i(U.uAtlas, 1); gl.uniform1f(U.uN, GLY.length);
      gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
      gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, gridTex);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
      gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, atlasTex);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      let tone = "", upA = null, gc = 0, gr = 0;
      function setup() {
        const bw = Math.round(W * d), bh = Math.round(H * d);
        if (c.width !== bw || c.height !== bh) { c.width = bw; c.height = bh; }
        gl.viewport(0, 0, bw, bh);
        gl.activeTexture(gl.TEXTURE0);
        if (gc !== cols || gr !== rows) { gc = cols; gr = rows; gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8UI, cols, rows, 0, gl.RGBA_INTEGER, gl.UNSIGNED_BYTE, grid); }
        if (atl && upA !== atl) {                         // the glyph atlas only changes with the font size or the pixel ratio
          upA = atl; gl.activeTexture(gl.TEXTURE1);
          gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, atl.w, atl.h, 0, gl.RGBA, gl.UNSIGNED_BYTE, atl.data);
        }
        gl.uniform2f(U.uView, W, H); gl.uniform2f(U.uCell, cw, chh); gl.uniform2f(U.uOrigin, ox, oy); gl.uniform1i(U.uCols, cols);
        gl.uniform2f(U.uHalf, 0.5 / (cw * 2 * d), 0.5 / (chh * 2 * d));
        tone = "";
      }
      function draw() {
        if (tone !== flat) { tone = flat; gl.uniform3fv(U.uPal, PAL().flat()); }
        gl.activeTexture(gl.TEXTURE0);
        gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, cols, rows, gl.RGBA_INTEGER, gl.UNSIGNED_BYTE, grid);
        gl.clear(gl.COLOR_BUFFER_BIT);
        gl.drawArraysInstanced(gl.TRIANGLES, 0, 6, cols * rows);
      }
      // a lost context takes the program and both textures with it: the page starts a fresh engine
      c.addEventListener("webglcontextlost", (e) => { e.preventDefault(); run = false; });
      c.addEventListener("webglcontextrestored", () => o.lost());
      let fence = null;
      const drawn = () => {
        if (!fence) { fence = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0); gl.flush(); return false; }
        return gl.getSyncParameter(fence, gl.SYNC_STATUS) === gl.SIGNALED;
      };
      return { kind: "gl", setup, draw, drawn };
    }
    function make2D() {
      const x = c.getContext("2d");
      if (!x) return null;
      let sheets = [], tone = "", upA = null;
      function setup() {
        const bw = Math.round(W * d), bh = Math.round(H * d);
        if (c.width !== bw || c.height !== bh) { c.width = bw; c.height = bh; }
        x.setTransform(d, 0, 0, d, 0, 0);
      }
      function draw() {
        if (!atl) return;
        if (tone !== flat || upA !== atl) {             // one tinted glyph sheet per palette colour
          tone = flat; upA = atl;
          const A = o.scratch(atl.w, atl.h); A.getContext("2d").putImageData(new ImageData(new Uint8ClampedArray(atl.data.buffer), atl.w, atl.h), 0, 0);
          sheets = PAL().map(([r, g, b]) => { const k = o.scratch(atl.w, atl.h), y = k.getContext("2d"); y.drawImage(A, 0, 0); y.globalCompositeOperation = "source-in"; y.fillStyle = `rgb(${r},${g},${b})`; y.fillRect(0, 0, k.width, k.height); return k; });
        }
        x.clearRect(0, 0, W, H);
        const gw = sheets[0].width / GLY.length, gh = sheets[0].height;
        for (let j = 0, k = 0; j < rows; j++) for (let i = 0; i < cols; i++, k++) {
          const g = grid[k * 4]; if (!g) continue;
          x.globalAlpha = grid[k * 4 + 1] / 255;
          x.drawImage(sheets[grid[k * 4 + 2]], g * gw, 0, gw, gh, ox + i * cw, oy + j * chh, cw, chh);
        }
        x.globalAlpha = 1;
      }
      return { kind: "2d", setup, draw, drawn: () => true };
    }

    // ---------------- loop ----------------
    let run = false, lid = 0, lastF = 0;
    const gpu = o.gl ? makeGPU() : make2D();
    if (!gpu) return null;
    const raf = G.requestAnimationFrame ? G.requestAnimationFrame.bind(G) : (f) => setTimeout(() => f(performance.now()), 16);
    // the page's still goes when the GPU has finished a frame, not when one was asked for;
    // the clock starts over with it, so the two cubes stand alike
    const shown = () => { if (begun || !gpu.drawn()) { if (!begun && !run) setTimeout(shown, 60); return; } begun = true; t0 = performance.now() - LEAD; o.live(); };
    const still = () => { if (!grid || !letters || !atl) return; raster(o.rm ? 3 : (performance.now() - t0) / 1000); gpu.draw(); if (o.rm) shown(); };
    function loop(ts) {
      lid = 0;
      if (!run) return;                                           // off screen or hidden tab: the loop stops instead of spinning
      lid = raf(loop);
      if (ts - lastF < o.frame || !letters || !atl) return;
      lastF = ts;
      raster(Math.max(0, ts - t0) / 1000); gpu.draw();
      shown();
    }
    return {
      kind: gpu.kind,
      size(m) { if (m.reveal && !o.rm) revealBase = (performance.now() - t0) / 1000; layout(m); gpu.setup(); still(); },   // reveal: the grid decodes in again
      ptr(x, y) { tmx = x; tmy = y; },
      look(p) { flat = p; if (!run) still(); },
      run(on) { run = on && !o.rm; if (run && !lid) lid = raf(loop); },
    };
  }

  if (!worker) return make;
  let api = null;
  G.onmessage = (e) => {
    const m = e.data;
    if (m.t === "init") {
      try { api = make(m.canvas, { gly: m.gly, mark: m.mark, hud: m.hud, gl: true, rm: m.rm, frame: m.frame, pal: m.pal, lost: () => G.postMessage({ t: "lost" }), live: () => G.postMessage({ t: "live" }) }); }
      catch (err) { G.postMessage({ t: "fail", why: String((err && err.message) || err) }); return; }
      G.postMessage(api ? { t: "ok" } : { t: "fail", why: "no webgl2 in worker" });
      return;
    }
    if (!api) return;
    if (m.t === "size") api.size(m); else if (m.t === "ptr") api.ptr(m.x, m.y); else if (m.t === "look") api.look(m.pal); else if (m.t === "run") api.run(m.on);
  };
}
