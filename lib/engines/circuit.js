// A dense WebGL2 engine, kept as plain JavaScript; its public surface is typed in circuit.d.ts.
/* ---------------- background: the circuit lattice ----------------
   The lattice engine, rebuilt as a living, multi-layer circuit board. One WebGL2 context
   on an OffscreenCanvas in a worker (main thread when that is missing), two stages:
     cells       → cols×rows RGBA8 targets, 15 times a second. Each fragment IS one 6×10 css-px cell and
                   resolves a stack of layers for it: HUD panels and the probe readout, IC packages
                   (DIP, QFP, BGA) with LEDs, plated holes and fiducials, the routed signal net with
                   passives, data and power buses, an inner copper layer, silkscreen, copper pour,
                   and the domain-warped heat field. Several small programs in a row (see LIB). The
                   light the cells emit is mipmapped: a free, correctly coloured bloom.
     raster pass → every device pixel, at display rate while the camera drifts: fetch its cell,
                   test one bit of a generated 6×10 bitmap glyph, add two bloom scales.
   Everything is a pure function of (cell, time), so the board can re-route itself, fire signal
   bursts out of busy chips, heat up around them and fault, with no CPU state at all. */
export function circuitEngine(G, worker) {
  // 5×7 font, rows as 5-bit hex pairs (spaces ignored); \x04 substrate dot, \x05 small block
  const F = {
    A: "0e11111f111111", B: "1e11111e11111e", C: "0e11101010110e", D: "1c12111111121c", E: "1f10101e10101f", F: "1f10101e101010",
    G: "0e11101711110f", H: "1111111f111111", I: "0e04040404040e", J: "0702020202120c", K: "11121418141211", L: "1010101010101f",
    M: "111b1515111111", N: "11111915131111", O: "0e11111111110e", P: "1e11111e101010", Q: "0e11111115120d", R: "1e11111e141211",
    S: "0f10100e01011e", T: "1f040404040404", U: "1111111111110e", V: "11111111110a04", W: "1111111515150a", X: "11110a040a1111",
    Y: "1111110a040404", Z: "1f01020408101f", 0: "0e11131519110e", 1: "040c040404040e", 2: "0e11010204081f", 3: "1f02040201110e",
    4: "02060a121f0202", 5: "1f101e0101110e", 6: "0608101e11110e", 7: "1f010204080808", 8: "0e11110e11110e", 9: "0e11110f01020c",
    "-": "0000001f000000", ".": "00000000000004", ":": "00040000000400", "/": "01020204080810", x: "0000110a040a11", "+": "0004041f040400",
    "=": "00001f001f0000", "*": "0004150e150400", "#": "0a0a1f0a1f0a0a", "[": "0e08080808080e", "]": "0e02020202020e", "<": "02040810080402",
    ">": "08040201020408", "_": "0000000000001f", "?": "0e110102040004", "%": "18190204081303", "@": "0e11171517100f", "(": "02040808080402",
    ")": "08040202020408", "|": "04040404040404", "!": "04040404040004", ",": "00000000000408", "'": "04040800000000", "&": "0c12140812110d",
    "\x04": "00000004000000", "\x05": "00000e0e0e0000",
  };
  // atlas: 7 blocks of 256 glyphs, 6×10 bits each. 0 trace masks · 1 chars · 2 masks + via ring ·
  // 3 masks + pad · 4 heavy masks (power) · 5 dotted masks (inner layer) · 6 shades and specials
  const AW = 256 * 6, AH = 70;
  function atlas() {
    const px = new Uint8Array(AW * AH);
    const put = (gi, blk, x, y, v = 255) => { if (x >= 0 && x < 6 && y >= 0 && y < 10) px[(blk * 10 + y) * AW + gi * 6 + x] = v; };
    const DIR = [[1, 0], [1, 1], [0, 1], [-1, 1], [-1, 0], [-1, -1], [0, -1], [1, -1]]; // E SE S SW W NW N NE (y down)
    const seg = (gi, blk, x0, y0, x1, y1, style) => {
      const n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0)) | 0, hz = Math.abs(x1 - x0) > Math.abs(y1 - y0);
      for (let i = 0; i <= n; i++) {
        const x = Math.round(x0 + ((x1 - x0) * i) / n), y = Math.round(y0 + ((y1 - y0) * i) / n);
        if (style === 2 && (x + y) & 1) continue;                      // dotted: every other bit
        put(gi, blk, x, y);
        if (style === 1) { if (hz) put(gi, blk, x, y + 1); else put(gi, blk, x + 1, y); }   // heavy: two bits wide
      }
    };
    const mask = (m, blk, style) => {
      const on = DIR.map((_, i) => (m >> i) & 1), bits = on.reduce((a, b) => a + b, 0);
      if (bits === 2) for (const [a, b] of [[0, 2], [2, 4], [4, 6], [6, 0]]) if (on[a] && on[b]) {   // right angle: chamfer it
        const ex = (d) => [2 + DIR[d][0] * (DIR[d][0] > 0 ? 3 : 2), 4 + DIR[d][1] * (DIR[d][1] > 0 ? 5 : 4)];
        const [ax, ay] = ex(a), [bx, by] = ex(b), cx = 2 + DIR[a][0] + DIR[b][0], cy = 4 + (DIR[a][1] + DIR[b][1]) * 2;
        seg(m, blk, ax, ay, cx, cy, style); seg(m, blk, cx, cy, bx, by, style); return;
      }
      for (let i = 0; i < 8; i++) if (on[i]) seg(m, blk, 2, 4, 2 + DIR[i][0] * 6, 4 + DIR[i][1] * 10, style);
    };
    for (let m = 0; m < 256; m++) {
      mask(m, 0, 0); mask(m, 2, 0); mask(m, 3, 0); mask(m, 4, 1); mask(m, 5, 2);
      for (let y = 2; y <= 6; y++) for (let x = 0; x <= 4; x++) {
        const edge = y === 2 || y === 6 || x === 0 || x === 4, corner = (y === 2 || y === 6) && (x === 0 || x === 4);
        if (!corner) put(m, 2, x, y, edge ? 255 : 0);
        if (y >= 3 && y <= 5 && x >= 1 && x <= 3) put(m, 3, x, y);
      }
    }
    for (const k in F) {
      const h = F[k].replace(/ /g, "");
      for (let y = 0; y < 7; y++) { const r = parseInt(h.substr(y * 2, 2), 16); for (let x = 0; x < 5; x++) if (r & (16 >> x)) put(k.charCodeAt(0), 1, x, y + 1); }
    }
    for (let y = 0; y < 10; y++) for (let x = 0; x < 6; x++) {        // block 6: shades 0..3, ball 5, arrow 6, diamond 7
      if ((x + y) % 4 === 0 && y % 2 === 0) put(0, 6, x, y);
      if ((x + y) % 2 === 0) put(1, 6, x, y);
      if ((x + y) % 4 !== 0) put(2, 6, x, y);
      put(3, 6, x, y);
      const dx = x - 2, dy = (y - 4.5) * 0.8;
      if (dx * dx + dy * dy <= 4.2 && x < 5 && y > 1 && y < 8) put(5, 6, x, y);
      if (x < 5 && y >= 2 && y <= 7 && x <= 4 - Math.abs(y - 4.5) * 1.3 + 0.6) put(6, 6, x, y);
      if (Math.abs(dx) * 1.6 + Math.abs(y - 4.5) <= 3.2) put(7, 6, x, y);
    }
    return px;
  }
  // strings for the shader: 32 per row, length in the last column
  const STR = [
    "XCYOS-SOC", "VOID-CORE", "RUNIT", "XBPS", "LIMINE", "BTRFS", "SNAPPER", "XCYWM", "WAYLAND", "PIPEWIRE", "GLIBC", "ZRAM", "SEATD", "GREETD", "ELOGIND", "DBUS",
    "[ OK ] RUNIT STAGE 2", "XBPS-INSTALL -SU", "SNAPPER: PRE #412", "LIMINE: ENTRY 3 BOOT", "XCYWM: DP-1 5120X2160@180", "BTRFS: SUBVOL @ RW", "ZRAM0: 8G ZSTD SWAP", "MOUNT /DEV/NVME0N1P2 /",
    "WLAN0: LINK UP 2.4G", "PIPEWIRE: 48KHZ Q256", "SV UP GREETD", "OXCY UPDATE: PRE #411", "LINUX 7.3.10 ZEN READY", "GREETD: SESSION XCYWM", "DBUS: SYSTEM BUS OK", "ELOGIND: SEAT0 READY",
    "WAYLAND-1 CONNECTED", "SNAPPER: POST #412", "XBPS: 3 PKGS UPDATED", "FSCK NVME0N1P1 CLEAN", "VOID GLIBC X86_64", "XCYSH: IDLE 0 FPS", "POLKITD: AGENT UP", "SCHED: BORE 1000HZ",
    "OXCY-ZRAM: PRIO 100", "OXCY DOCTOR: GREEN", "LIMINE: SNAPSHOT 410", "UDEVD: COLDPLUG DONE", "AGETTY TTY2 READY", "ACPID: POWER BUTTON", "NM: CONNECTED VOIDNET", "XBPS: SIG 5A:E3 OK",
    "XCYOS-MB REV0.1", "GND", "+3V3", "+5V", "VCORE", "BOOT", "JTAG", "UART0", "NVME0", "PCIE X4", "USB-C", "SPI0", "I2C1", "CLK 24M", "RST", "PWR",
    "HEXDUMP", "SCOPE CH1", "SYSLOG", "SPECTRUM", "THERMAL", "WATERFALL", "RADAR", "CORES",
    // 72.. breach headers, 75.. fault lines
    "!! FAULT 0x", "REPAIR 0x", "[ OK ] PATCHED 0x",
    "SEGFAULT AT 0x7F3A0C", "ECC: UNCORRECTABLE", "PANIC: CPU2 MCE", "DMA: BAD DESCRIPTOR", "NET 41: TRACE OPEN", "I/O ERR SECTOR 0x1F4",
    "OOPS: NULL DEREF", "WATCHDOG: SOFT LOCKUP", "CRC MISMATCH 0xE3", "BUS ERR @ 0x00FF", "BTRFS: CSUM FAILED", "THERMAL TRIP CPU0",
    "XBPS: SIG INVALID", "RUNIT: SV CRASHLOOP", "LIMINE: BAD ENTRY", "STACK SMASH DETECTED",
  ];
  function strTex() {
    const px = new Uint8Array(32 * STR.length);
    STR.forEach((s, r) => { for (let i = 0; i < Math.min(31, s.length); i++) px[r * 32 + i] = s.charCodeAt(i); px[r * 32 + 31] = Math.min(31, s.length); });
    return px;
  }

  const VS = `#version 300 es
  void main(){ vec2 p = vec2(gl_VertexID == 1 ? 3.0 : -1.0, gl_VertexID == 2 ? 3.0 : -1.0); gl_Position = vec4(p, 0.0, 1.0); }`;

  // The cells are worked out by several programs, not one. Direct3D's compiler inlines every call and
  // unrolls every loop whose count it can see: as one program this took it 10 s on a fast PC, on Windows
  // only (December 2026). So: loop counts go through uK (always 1), one call site instead of four where
  // there is a choice, and every program writes ONE target. A second target makes ANGLE compile again at
  // the first draw, on the thread that draws the whole page: that was a 12 s freeze.
  //   PRE    the still's own cells, with pulses: small, so the board moves while the rest compiles
  //   BASE   the board · PANEL the windows over it · FX the faults
  //   POST   the pointer's glow, click rings, scan line · GLOW the emitted light
  // A cell is rgba8: glyph, brightness, light, and block | palette << 3 | kind << 6 (1 copper, 2 part)
  const LIB = `#version 300 es
  precision highp float; precision highp int;
  uniform vec2 uG; uniform ivec2 uC0; uniform float uT, uCT, uAsp, uSig;
  uniform vec2 uPtr, uPtrS; uniform vec3 uClk[4]; uniform vec3 uPal[6];
  uniform vec4 uZ[4], uZb[4];                         // breaches: x, y, radius, t0 · life, seed, repair angle
  uniform highp sampler2D uStr, uIn;
  uniform int uK;
  out vec4 o;
  const int E = 1, SE = 2, S = 4, SW = 8, W = 16, NW = 32, N = 64, NE = 128;
  const ivec2 SP = ivec2(12, 6), CT = ivec2(6, 5), TL = ivec2(72, 30), SP2 = ivec2(16, 8);
  int gi = 0, blk = 0, pal = 0; float k = 0.0, acc = 0.0;
  void put(int g, int b, int p, float kk, float a){ gi = g; blk = b; pal = p; k = kk; acc = a; }

  uint hh(uint x){ x ^= x >> 16; x *= 0x7FEB352Du; x ^= x >> 15; x *= 0x846CA68Bu; x ^= x >> 16; return x; }
  uint hp(ivec2 p, uint s){ return hh(uint(p.x + 65536) * 0x9E3779B1u ^ hh(uint(p.y + 65536) * 0x85EBCA77u ^ s)); }
  float hf(ivec2 p, uint s){ return float(hp(p, s) >> 8) / 16777215.0; }
  float vn(vec2 p){
    ivec2 i = ivec2(floor(p)); vec2 f = fract(p); f = f * f * (3.0 - 2.0 * f);
    return mix(mix(hf(i, 3u), hf(i + ivec2(1, 0), 3u), f.x), mix(hf(i + ivec2(0, 1), 3u), hf(i + ivec2(1, 1), 3u), f.x), f.y);
  }
  float fbm(vec2 p){ float a = 0.5, s = 0.0; for (int i = 0; i < 4 * uK; i++){ s += a * vn(p); p = mat2(1.6, 1.2, -1.2, 1.6) * p; a *= 0.5; } return s; }
  ivec2 fdiv(ivec2 a, ivec2 b){ return ivec2(floor(vec2(a) / vec2(b))); }
  int tmask(int m){                                   // the same mask with x and y swapped
    int r = m & (SE | NW);
    if ((m & E) != 0) r |= S; if ((m & S) != 0) r |= E; if ((m & W) != 0) r |= N; if ((m & N) != 0) r |= W;
    if ((m & SW) != 0) r |= NE; if ((m & NE) != 0) r |= SW; return r;
  }
  int strc(int row, int i){ return int(texelFetch(uStr, ivec2(i, row), 0).r * 255.0 + 0.5); }
  int hexc(uint v){ v &= 15u; return v < 10u ? 48 + int(v) : 55 + int(v); }
  int hexd(uint v, int i, int n){ return hexc(v >> uint(4 * (n - 1 - i))); }
  int decd(int v, int i, int n){ int d = 1; for (int j = 0; j < n - 1 - i; j++) d *= 10; return 48 + (v / d) % 10; }
  int scram(ivec2 c){ uint r = hp(c, uint(uT * 30.0)); return (r & 1u) == 0u ? hexc(r >> 1) : 65 + int((r >> 5) % 26u); }

  /* ---- packages: one per 72×30 tile, about two in five ---- */
  bool chip(ivec2 tile, out ivec4 R, out uint ch){
    uint h = hp(tile, 31u); ch = hp(tile, 32u);
    ivec2 b0 = tile * CT + ivec2(1 + int(h & 1u), 1 + int((h >> 1) & 1u));
    int bw = 2 + int((h >> 2) & 1u);
    R = ivec4(b0.x * 12 + 1, b0.y * 6 + 2, (b0.x + bw) * 12 - 2, b0.y * 6 + 10);
    return ((h >> 8) & 255u) < 104u;
  }
  float actAt(uint ch, float t){ float ep = max(0.0, t / 3.3 + float(ch & 63u) * 0.11); return hh(ch ^ uint(floor(ep))) % 5u < 2u ? 1.0 : 0.0; }
  float actS(uint ch, float t){
    float ep = max(0.0, t / 3.3 + float(ch & 63u) * 0.11), f = fract(ep);
    return actAt(ch, t) * smoothstep(0.0, 0.12, f) * smoothstep(1.0, 0.85, f);
  }
  bool hole(ivec2 tile){ return hf(tile, 95u) < 0.45; }

  /* ---- the signal net: a jittered node per 12×6 block; blocks under a package become its pins ---- */
  bool node(ivec2 b, out ivec2 P, out int role){
    uint h = hp(b, 11u);
    P = b * SP + ivec2(2 + int(h % 8u), 1 + int((h >> 8) % 4u));
    role = 0;
    ivec2 tile = fdiv(b, CT);
    if (b == tile * CT && hole(tile)) return false;
    ivec4 R; uint ch;
    if (chip(tile, R, ch) && b.x * 12 + 11 >= R.x && b.x * 12 <= R.z && b.y * 6 + 5 >= R.y && b.y * 6 <= R.w){
      P.x = R.x + 2 + ((clamp(P.x, R.x + 2, R.z - 2) - R.x - 2) & ~1);
      role = b.y * 6 < R.y ? 1 : 2;
      P.y = role == 1 ? R.y - 1 : R.w + 1;
      return true;
    }
    return ((h >> 16) & 255u) < 206u;
  }
  bool sameChip(ivec2 a, int ra, ivec2 b, int rb){ return ra != 0 && rb != 0 && fdiv(a, CT) == fdiv(b, CT); }
  // route lifetimes: each edge lives through 14 s epochs; new routes are drawn in, dead ones erased
  void life(ivec2 eb, uint salt, float base, out bool now, out bool pre, out float gr){
    float E0 = uT / 14.0 + hf(eb, salt + 9u) * 13.0;
    int ep = int(floor(E0)); gr = fract(E0) * 14.0 * 26.0;
    bool keep = hf(eb, salt) < base;
    now = keep || hf(eb + ivec2(ep * 7, ep * 13), salt + 5u) < 0.24;
    pre = keep || hf(eb + ivec2(ep * 7 - 7, ep * 13 - 13), salt + 5u) < 0.24;
  }
  bool alive(ivec2 eb, uint salt, float base, float L){ bool a, b; float g; life(eb, salt, base, a, b, g); return a || (b && g < L); }
  bool pathR(ivec2 c, ivec2 A, ivec2 B, uint e, out int mm, out float s, out int kk){
    mm = 0; s = 0.0; kk = 0;
    if (c.x < A.x || c.x > B.x) return false;
    int dy = B.y - A.y, ady = abs(dy), sy = dy > 0 ? 1 : -1, dx = B.x - A.x;
    kk = A.x + 1 + int(e % uint(max(1, dx - ady - 1)));
    int row;
    if (c.x < kk){ row = A.y; mm = E | (c.x > A.x ? W : 0); }
    else if (c.x <= kk + ady){ int j = c.x - kk; row = A.y + sy * j; mm = (j == 0 ? W : (sy > 0 ? NW : SW)) | (j == ady ? E : (sy > 0 ? SE : NE)); }
    else { row = B.y; mm = W | E; }
    if (c.x == B.x) mm &= ~E;
    if (c.y != row) return false;
    s = float(c.x - A.x); return true;
  }
  bool pathD(ivec2 c, ivec2 A, ivec2 C, uint e, out int mm, out float s){
    mm = 0; s = 0.0;
    if (c.y < A.y || c.y > C.y) return false;
    int dx = C.x - A.x, sx = dx > 0 ? 1 : (dx < 0 ? -1 : 0), dy = C.y - A.y;
    int r = A.y + 1 + int(e % uint(max(1, dy - 1)));
    if (sx == 0){ if (c.x != A.x) return false; mm = (c.y > A.y ? N : 0) | (c.y < C.y ? S : 0); s = float(c.y - A.y); }
    else if (c.x == A.x && c.y <= r){ mm = (c.y > A.y ? N : 0) | (c.y < r ? S : (sx > 0 ? E : W)); s = float(c.y - A.y); }
    else if (c.y == r && (c.x - A.x) * sx > 0 && (C.x - c.x) * sx > 0){ mm = E | W; s = float(r - A.y + abs(c.x - A.x)); }
    else if (c.x == C.x && c.y >= r){ mm = (c.y < C.y ? S : 0) | (c.y > r ? N : (sx > 0 ? W : E)); s = float(r - A.y + abs(dx) + c.y - r); }
    else return false;
    return true;
  }
  // background traffic: short packets, per edge, reshuffled every few seconds
  float traffic(float s, uint e){
    if (((hh(e ^ uint(floor(uT / 9.0 + float(e & 7u) * 0.37))) >> 5) & 7u) > 2u) return 0.0;      // ~3 in 8 edges carry traffic
    float spd = 4.0 + float((e >> 4) & 15u) * 0.8, P = 48.0 + float((e >> 8) & 31u);
    float dir = ((e >> 13) & 1u) == 1u ? 1.0 : -1.0;
    float d = mod(dir * (uT * spd - s) + float((e >> 14) & 1023u), P), tail = 5.0 + float((e >> 24) & 7u);
    return d < tail ? 1.0 - d / tail : 0.0;
  }
  // chip bursts: every node knows its distance to the nearest package; a busy package emits
  // rings that run outward through the copper, so bursts visibly leave the chip and fan out
  float phiN(ivec2 P, out uint src){
    float best = 1e5; src = 0u; ivec2 tl = fdiv(P, TL);
    for (int j = -1; j <= 1 * uK; j++) for (int i = -1; i <= 1 * uK; i++){
      ivec4 R; uint ch;
      if (chip(tl + ivec2(i, j), R, ch)){
        vec2 cc = vec2(R.x + R.z, R.y + R.w) * 0.5;
        float d = abs(float(P.x) - cc.x) + abs(float(P.y) - cc.y) * 1.6;
        if (d < best){ best = d; src = ch; }
      }
    }
    return best;
  }
  float wave(float u, uint src){
    if (u > 200.0) return 0.0;
    float d = mod(uT * 15.0 - u, 32.0);
    if (d > 7.0) return 0.0;
    return (1.0 - d / 7.0) * actAt(src, uT - u / 15.0) * (1.0 - u / 200.0);
  }
  void edge(int mm, float s, float L, uint e, ivec2 eb, uint salt, float base, ivec2 A, ivec2 B,
            inout int m, inout float pv, inout float wv, inout float hd, inout float flt){
    bool now, pre; float gr; life(eb, salt, base, now, pre, gr);
    if (!(now && pre)){
      if (now){ if (s > gr) return; hd = max(hd, max(0.0, 1.0 - (gr - s) / 4.0)); }
      else if (pre){ if (s < gr) return; if (s - gr < 2.0) hd = -1.0; }
      else return;
    }
    m |= mm;
    pv = max(pv, traffic(s, e));
    uint sa, sb; float pa = phiN(A, sa), pb = phiN(B, sb), f = s / max(L, 1.0);
    wv = max(wv, wave(mix(pa, pb, f), f < 0.5 ? sa : sb));
    float fe = floor(uT / 9.0 + hf(eb, salt + 13u) * 9.0);
    if (hf(eb + ivec2(int(fe) * 5, 3), salt + 17u) < 0.01 && hf(ivec2(int(uT * 14.0), 1), salt + uint(eb.x)) < 0.65) flt = 1.0;
  }

  /* ---- buses: ribbons of parallel lanes that jog at 45° between segments ---- */
  bool bus(int a, int q, int q0, int nl, int sl, int key, uint salt, out int m, out int lane, out bool end){
    m = 0; lane = 0; end = false;
    int sg = int(floor(float(a) / float(sl))), x = a - sg * sl;
    if (hf(ivec2(sg, key), salt) > 0.82) return false;
    int op = int(hp(ivec2(sg - 1, key), salt + 1u) % 7u) - 3, on = int(hp(ivec2(sg, key), salt + 1u) % 7u) - 3;
    int d = on - op, ad = abs(d), sd = d > 0 ? 1 : -1, base;
    if (x <= ad && ad > 0){ base = q0 + op + sd * x; m = (x == 0 ? W : (sd > 0 ? NW : SW)) | (x == ad ? E : (sd > 0 ? SE : NE)); }
    else { base = q0 + on; m = W | E; }
    lane = q - base;
    if (lane < 0 || lane >= nl) return false;
    if (x == 0 && hf(ivec2(sg - 1, key), salt) > 0.82){ m &= ~(W | NW | SW); end = true; }
    if (x == sl - 1 && hf(ivec2(sg + 1, key), salt) > 0.82){ m &= ~E; end = true; }
    return true;
  }

  /* ---- HUD panels: windows that unfold over the board, live, then fold away ---- */
  float wf(float x, int kind){
    float a = x * 0.33 - uT * 5.0;
    if (kind == 0) return sin(a) * 0.8 + 0.25 * sin(a * 3.1 + uT);
    if (kind == 1) return (sin(a) > 0.0 ? 0.85 : -0.85);
    return fract(a / 6.2832) * 1.8 - 0.9;
  }
  bool panel(ivec2 c){
    ivec2 tile = fdiv(c, TL);
    float ep = uT / 11.0 + hf(tile, 101u) * 11.0, f = fract(ep); int pi = int(floor(ep));
    if (hf(tile + ivec2(pi * 3, pi * 5), 102u) >= 0.16) return false;
    uint h = hp(tile + ivec2(pi, 0), 103u);
    int x0 = tile.x * 72 + 6 + int(h % 22u), y0 = tile.y * 30 + 2 + int((h >> 5) % 8u);
    int w = 32 + int((h >> 8) % 8u), hgt = 10 + int((h >> 11) % 4u), ty = int((h >> 14) % 8u);
    int x1 = x0 + w - 1, y1 = y0 + hgt - 1;
    if (c.x < x0 || c.x > x1 || c.y < y0 || c.y > y1) return false;
    float a = min(clamp(f / 0.06, 0.0, 1.0), clamp((1.0 - f) / 0.05, 0.0, 1.0));
    int cy = (y0 + y1) / 2, hh2 = int(a * float(hgt) * 0.5 + 0.5);
    int yt = max(y0, cy - hh2), yb = min(y1, cy + hh2);
    if (c.y < yt || c.y > yb) return false;
    bool bx = c.x == x0 || c.x == x1, by = c.y == yt || c.y == yb;
    float lit = 0.5 + 0.5 * (1.0 - a);
    if (bx || by){
      int mm = (c.x > x0 && by ? W : 0) | (c.x < x1 && by ? E : 0) | (c.y > yt && bx ? N : 0) | (c.y < yb && bx ? S : 0);
      bool corner = bx && by;
      put(mm, 0, corner ? 1 : 0, corner ? 0.85 : 0.42 * lit + 0.1, corner ? 0.8 : 0.15);
      if (c.y == yt && a >= 1.0){                       // title in the top rule
        int tr = 64 + ty, L = strc(tr, 31), j = c.x - x0 - 3;
        if (j == -1 || j == L) put(0, 0, 0, 0.0, 0.0);
        else if (j >= 0 && j < L) put(strc(tr, j), 1, 1, 0.75, 0.5);
      }
      if (c.y == yt && c.x == x1 - 3) put(hexc(hp(tile, uint(pi))), 1, 0, 0.4, 0.0);
      return true;
    }
    put(0, 0, 0, 0.0, 0.0);
    if (a < 1.0) return true;
    int ix = c.x - x0 - 2, iy = c.y - yt - 1, wi = w - 4, hi = hgt - 2;
    if (ix < 0 || ix >= wi) return true;
    if (ty == 0){                                         // hexdump, scrolling
      int line = iy + int(uT * 4.0); uint lh = hh(uint(line) * 2654435761u ^ h);
      if (ix < 5) put(hexd(uint(line) * 16u + 0x7F300u, ix, 5), 1, 0, 0.32, 0.0);
      else if (ix >= 7){ int bi = (ix - 7) / 3, sb = (ix - 7) % 3;
        if (bi < 8 && sb < 2) put(hexc(hh(lh + uint(bi)) >> uint(sb * 4)), 1, iy == hi - 1 ? 1 : 0, iy == hi - 1 ? 0.8 : 0.5, iy == hi - 1 ? 0.7 : 0.0);
        else if (ix >= 32 && ix < 36) put(46, 1, 0, 0.25, 0.0); }
    } else if (ty == 1){                                  // scope trace with graticule
      int mid = hi / 2, kind = int((h >> 18) % 3u); float amp = float(hi / 2 - 1);
      int y0w = mid - int(floor(wf(float(ix), kind) * amp + 0.5));
      int yl = mid - int(floor(wf(float(ix - 1), kind) * amp + 0.5)), yr = mid - int(floor(wf(float(ix + 1), kind) * amp + 0.5));
      if (iy == y0w){
        int mm = (yl == y0w ? W : (yl == y0w - 1 ? NW : (yl == y0w + 1 ? SW : (yl < y0w ? N : S))))
               | (yr == y0w ? E : (yr == y0w - 1 ? NE : (yr == y0w + 1 ? SE : (yr < y0w ? N : S))));
        if (ix == 0) mm &= ~(W | NW | SW);
        put(mm, 0, 2, 0.85, 0.9);
      } else if (iy > min(y0w, yr) && iy < max(y0w, yr)) put(N | S, 0, 2, 0.8, 0.85);
      else if (iy == mid && (ix & 1) == 0) put(45, 1, 0, 0.16, 0.0);
      else if (ix % 8 == 0 && (iy & 1) == 0) put(4, 1, 0, 0.22, 0.0);
    } else if (ty == 2){                                  // syslog, newest line typing in
      float rate = 1.4; int L0 = iy + int(uT * rate), sr = 16 + int(hh(uint(L0) ^ h) % 32u), sl = strc(sr, 31);
      bool last = iy == hi - 1; int typed = last ? int(fract(uT * rate) * 48.0) : 99;
      if (ix > typed) return true;
      if (ix == 0) put(91, 1, 0, 0.3, 0.0);
      else if (ix <= 4) put(decd((L0 * 37) % 10000, ix - 1, 4), 1, 0, 0.3, 0.0);
      else if (ix == 5) put(93, 1, 0, 0.3, 0.0);
      else if (ix - 7 >= 0 && ix - 7 < sl){ int ch2 = strc(sr, ix - 7); bool ok = ix - 7 < 6 && sr == 16;
        put(ch2, 1, ok ? 1 : 0, last ? 0.85 : 0.5, last ? 0.5 : (ok ? 0.6 : 0.0)); }
      else if (last && ix == typed && fract(uT * 3.0) < 0.5) put(5, 1, 1, 0.9, 1.0);
    } else if (ty == 3){                                  // spectrum bars with peak caps
      float v = vn(vec2(float(ix / 2) * 0.6, uT * 3.2)) * 0.8 + 0.25 * vn(vec2(float(ix) * 2.0, uT * 9.0));
      int hb = int(v * float(hi)), fromB = hi - 1 - iy;
      if ((ix & 1) == 0 && fromB < hb) put(5, 1, fromB > hi * 2 / 3 ? 4 : (fromB > hi / 3 ? 1 : 2), 0.55 + 0.4 * float(fromB) / float(hi), 0.6);
      else if ((ix & 1) == 0 && fromB == hb) put(45, 1, 0, 0.55, 0.0);
    } else if (ty == 5){                                  // waterfall: a spectrogram scrolling down
      float v = vn(vec2(float(ix) * 0.35, (float(iy) - uT * 7.0) * 0.45)) * 0.75 + 0.35 * vn(vec2(float(ix) * 1.3 + 9.0, (float(iy) - uT * 7.0) * 1.1));
      v *= 0.7 + 0.5 * exp(-pow(float(ix) - float(wi) * (0.5 + 0.3 * sin(uT * 0.7)), 2.0) / 30.0);
      int s = int(clamp((v - 0.3) * 6.5, 0.0, 4.99));
      if (s > 0) put(s - 1, 6, s >= 4 ? 4 : (s == 3 ? 3 : (s == 2 ? 1 : 2)), 0.18 + 0.14 * float(s), s >= 2 ? 0.25 * float(s - 1) : 0.0);
    } else if (ty == 6){                                  // radar: a rotating sweep that paints blips
      vec2 dd = vec2(float(ix) - float(wi) * 0.5, (float(iy) - float(hi) * 0.5 + 0.5) * 1.667);
      float r = length(dd), R = float(hi) * 0.5 * 1.667, ang = atan(dd.y, dd.x), sw = mod(uT * 1.8, 6.2832);
      float lag = mod(sw - ang, 6.2832);
      if (r > R + 0.5) return true;
      bool blip = hf(ivec2(ix, iy), h + uint(floor((uT * 1.8 - ang) / 6.2832))) < 0.03 && r > 2.0;
      if (blip && lag < 3.5) put(7, 6, lag < 0.4 ? 1 : 4, 0.95 - lag * 0.2, 1.0 - lag * 0.25);
      else if (lag < 0.14) put(5, 1, 1, 0.85, 0.9);
      else if (lag < 0.9 && ((ix + iy) & 1) == 0) put(4, 1, 1, 0.55 * (1.0 - lag / 0.9) + 0.1, 0.6 * (1.0 - lag / 0.9));
      else if (abs(r - R + 1.0) < 0.8 || abs(r - R * 0.5) < 0.7) put(4, 1, 0, 0.3, 0.0);
      else if (ix == wi / 2 || abs(dd.y) < 0.6) put(4, 1, 0, 0.14, 0.0);
    } else if (ty == 7){                                  // core grid: load per core, label and bar
      int cx = ix / 6, cy = iy / 2, lx = ix % 6, ly = iy % 2;
      float ld = clamp(vn(vec2(float(cx * 7 + cy * 3), uT * 1.3)) * 1.3 - 0.1, 0.0, 1.0);
      if (lx == 5) return true;
      if (ly == 0){
        if (lx == 0) put(67, 1, 0, 0.3, 0.0);
        else if (lx <= 2) put(decd(cx + cy * 6, lx - 1, 2), 1, 0, 0.3, 0.0);
        else put(decd(int(ld * 99.0), lx - 3, 2), 1, ld > 0.8 ? 4 : 0, 0.3 + 0.4 * ld, ld > 0.8 ? 0.8 : 0.0);
      } else {
        bool on = float(lx) / 5.0 < ld;
        put(on ? 2 : 0, 6, ld > 0.8 ? 4 : (ld > 0.5 ? 3 : 1), on ? 0.3 + 0.5 * ld : 0.1, on ? ld : 0.0);
      }
    } else {                                              // thermal map of the board underneath
      float v = fbm(vec2(float(c.x), float(c.y) * 1.6) * 0.06 + vec2(uT * 0.16, uT * 0.05)) + 0.08 * sin(uT * 2.0 + float(ix) * 0.3);
      int s = int(clamp((v - 0.34) * 9.0, 0.0, 3.99));
      if (s > 0) put(s - 1, 6, s == 3 ? 4 : (s == 2 ? 3 : 0), 0.16 + 0.12 * float(s), s == 3 ? 0.6 : (s == 2 ? 0.3 : 0.0));
    }
    return true;
  }

  // faint hex code in the open areas: words of 2–4 digits, rows that come and go, slow mutation,
  // and read heads sweeping across that brighten and re-roll what they pass
  bool hexCell(ivec2 c, float heat, float t, out int g, out float kk, out float a){
    g = 0; kk = 0.0; a = 0.0;
    float zone = vn(vec2(c.x, float(c.y) * uAsp) / 26.0 + vec2(t * 0.03, 3.7));
    if (zone < 0.4) return false;
    ivec2 rw = ivec2(c.x / 24, c.y);
    uint rh = hp(rw, 121u);
    int wl = 2 + int(rh % 3u), col = c.x % (wl + 2);
    if (col >= wl || ((rh >> 4) & 7u) == 0u || hf(rw + ivec2(int(floor(t / 9.0 + float(rh & 63u) * 0.1)), 0), 122u) > 0.8) return false;
    float sweep = mod(float(c.x) * 0.6 + float(c.y) * 1.7 - t * 22.0 + float((rh >> 8) & 255u), 260.0);
    float hd2 = sweep < 6.0 ? 1.0 - sweep / 6.0 : 0.0;
    float rate = 0.25 + float((rh >> 16) & 7u) * 0.35 + hd2 * 20.0;
    float fade = smoothstep(0.4, 0.52, zone);
    g = hexc(hp(c, uint(floor(t * rate + hf(c, 123u) * 7.0))));
    kk = (0.05 + 0.035 * heat) * fade + 0.24 * hd2; a = 0.6 * hd2;
    return true;
  }

  bool probe(ivec2 sc, out ivec2 l){                   // the readout beside the pointer
    l = sc - ivec2(floor(uPtrS)) - ivec2(3, 2);
    return uPtrS.x > -1000.0 && l.x >= 0 && l.x <= 21 && l.y >= 0 && l.y <= 4;
  }
  float tearing(ivec2 sc, inout ivec2 c){              // a thin band slips sideways for a moment
    int te = int(floor(uT * 2.5));
    if (uSig <= 0.5 || hf(ivec2(te, 7), 71u) >= 0.16 || fract(uT * 2.5) >= 0.22) return 0.0;
    int g0 = int(hf(ivec2(te, 8), 72u) * uG.y), gh = 1 + int(hf(ivec2(te, 9), 73u) * 3.0);
    if (sc.y < g0 || sc.y >= g0 + gh) return 0.0;
    c.x += (hf(ivec2(te, 10), 74u) < 0.5 ? -1 : 1) * (2 + int(hf(ivec2(te, 11), 75u) * 9.0));
    return 1.0;
  }
  void take(vec4 d, out bool wire, out bool live){
    int a = int(d.a * 255.0 + 0.5);
    gi = int(d.r * 255.0 + 0.5); k = d.g; acc = d.b; blk = a & 7; pal = (a >> 3) & 7; wire = (a >> 6) == 1; live = (a >> 6) == 2;
  }
  void give(bool wire, bool live){
    o = vec4(float(gi) / 255.0, clamp(k, 0.0, 1.0), clamp(acc, 0.0, 1.0), float(blk | (pal << 3) | (live ? 128 : wire ? 64 : 0)) / 255.0);
  }`;

  const BASE = LIB + `
  void main(){
    ivec2 sc = ivec2(gl_FragCoord.xy);
    ivec2 c = sc + uC0;
    float t = uT; tearing(sc, c);
    ivec2 tl = fdiv(c, TL);
    // heat: the domain-warped field, pushed up around busy packages
    vec2 p = vec2(c.x, float(c.y) * uAsp) / 38.0;
    vec2 wq = vec2(fbm(p * 0.6 + vec2(t * 0.016, 1.7)), fbm(p * 0.6 + vec2(4.3, -t * 0.012)));
    float n = fbm(p + 1.6 * wq + vec2(t * 0.009, -t * 0.007));
    float hot = 0.0;
    for (int j = -1; j <= 1 * uK; j++) for (int i = -1; i <= 1 * uK; i++){
      ivec4 R; uint ch;
      if (chip(tl + ivec2(i, j), R, ch)){
        vec2 dd = (vec2(c) - vec2(R.x + R.z, R.y + R.w) * 0.5) * vec2(1.0, uAsp);
        hot += actS(ch, t) * exp(-dot(dd, dd) / 900.0);
      }
    }
    float n2 = n + 0.32 * hot, heat = smoothstep(0.28, 0.72, n2);
    float lv = n2 * 8.0, fr = fract(lv), ce = min(fr, 1.0 - fr);
    vec2 gr = vec2(dFdx(lv), dFdy(lv)); float gl = max(length(gr), 1e-4);

    bool done = false, wire = false, live = false;
    int hxg = 0; float hxk = 0.0, hxa = 0.0;
    float pv = 0.0, wv = 0.0, hd = 0.0, flt = 0.0;

    // probe readout, screen-anchored beside the pointer
    {
      ivec2 l;
      if (probe(sc, l)){
        done = true; live = true;
        bool bx = l.x == 0 || l.x == 21, by = l.y == 0 || l.y == 4;
        ivec2 wc = ivec2(floor(uPtr));
        uint nh = hp(fdiv(wc, SP), 11u);
        if (bx || by) put((l.x > 0 && by ? W : 0) | (l.x < 21 && by ? E : 0) | (l.y > 0 && bx ? N : 0) | (l.y < 4 && bx ? S : 0), 0, 1, (bx && by) ? 0.8 : 0.4, 0.4);
        else {
          int x = l.x - 2;
          put(0, 0, 0, 0.0, 0.0);
          if (l.y == 1){
            if (x == 0) put(88, 1, 1, 0.7, 0.6); else if (x == 1) put(58, 1, 0, 0.5, 0.0);
            else if (x >= 2 && x < 6) put(hexd(uint(wc.x), x - 2, 4), 1, 0, 0.75, 0.0);
            else if (x == 7) put(89, 1, 1, 0.7, 0.6); else if (x == 8) put(58, 1, 0, 0.5, 0.0);
            else if (x >= 9 && x < 13) put(hexd(uint(wc.y), x - 9, 4), 1, 0, 0.75, 0.0);
          } else if (l.y == 2){
            int volt = int(nh % 4u);
            if (x < 4) put(x == 0 ? 78 : x == 1 ? 69 : x == 2 ? 84 : 58, 1, 1, 0.6, 0.4);
            else if (x >= 4 && x < 8) put(hexd(nh, x - 4, 4), 1, 0, 0.75, 0.0);
            else if (x >= 9 && x < 13){
              int vv[16] = int[](51,46,51,86, 49,46,56,86, 53,46,48,86, 71,78,68,32);
              put(vv[volt * 4 + x - 9], 1, volt == 3 ? 0 : 3, 0.75, 0.5);
            }
          } else if (l.y == 3){
            float lvl = 0.5 + 0.5 * sin(t * 6.0 + float(nh & 255u)) * vn(vec2(t * 4.0, float(nh & 15u)));
            if (x < 4) put(x == 0 ? 83 : x == 1 ? 73 : x == 2 ? 71 : 58, 1, 1, 0.6, 0.4);
            else if (x >= 4 && x < 18) { bool on = float(x - 4) / 14.0 < lvl; put(on ? 5 : 4, 1, on ? 1 : 0, on ? 0.8 : 0.25, on ? 0.8 : 0.0); }
          }
        }
      }
    }

    ivec4 R; uint ch;
    bool hasChip = chip(tl, R, ch);
    float act = hasChip ? actS(ch, t) : 0.0;
    int ctype = int((ch >> 20) % 3u);
    if (!done && hasChip && c.x >= R.x && c.x <= R.z && c.y >= R.y && c.y <= R.w){
      done = true; live = true;
      ivec2 l = c - R.xy; int cw = R.z - R.x, chh = R.w - R.y;
      bool bx = l.x == 0 || l.x == cw, by = l.y == 0 || l.y == chh;
      float boot = actAt(ch, t) * step(fract(max(0.0, t / 3.3 + float(ch & 63u) * 0.11)), 0.1);
      if (bx || by){
        int mm = (l.x > 0 && by ? W : 0) | (l.x < cw && by ? E : 0) | (l.y > 0 && bx ? N : 0) | (l.y < chh && bx ? S : 0);
        put(mm, 0, 1, 0.36 + 0.12 * heat + 0.24 * act, 0.4 * act);
      } else if (l.y == 2){
        int wi = int(ch % 16u), L = strc(wi, 31), x0 = (cw + 1 - L) / 2, j = l.x - x0;
        if (j >= 0 && j < L) put(boot > 0.0 ? scram(c) : strc(wi, j), 1, act > 0.5 ? 1 : 0, 0.62 + 0.3 * act, 0.5 * act);
      } else if (l.y == 1 && l.x == 2) put(0, 2, 0, 0.45, 0.0);
      else if (l.y == 1 && l.x >= 4 && l.x <= 6) put(l.x == 4 ? 85 : decd(int(ch % 97u), l.x - 5, 2), 1, 0, 0.22, 0.0);
      else if (ctype == 0){                               // DIP: register readout and a load meter
        if (l.y == 4 && l.x >= 2 && l.x < 8) put(l.x == 2 ? 48 : l.x == 3 ? 120 : hexc(hp(c, uint(floor(t * (act > 0.5 ? 14.0 : 0.7))) ^ ch)), 1, 0, 0.38 + 0.25 * act, 0.0);
        else if (l.y == 6 && l.x >= 2 && l.x <= cw - 2){
          float lvl = 0.5 + 0.5 * sin(t * (1.3 + float(ch >> 28) * 0.4) + float(ch & 255u)) * (0.4 + 0.6 * act);
          bool on = float(l.x - 2) / float(cw - 4) < lvl;
          put(on ? 5 : 4, 1, on ? 1 : 0, on ? 0.4 + 0.35 * act : 0.18, on ? 0.75 * act : 0.0);
        }
      } else if (ctype == 1){                             // QFP: a die window that churns while busy
        int dw = 10, dx0 = (cw - dw) / 2;
        ivec2 dl = l - ivec2(dx0, 4);
        if (dl.x >= 0 && dl.x <= dw && dl.y >= 0 && dl.y <= 3){
          bool ex = dl.x == 0 || dl.x == dw, ey = dl.y == 0 || dl.y == 3;
          if (ex || ey) put((dl.x > 0 && ey ? W : 0) | (dl.x < dw && ey ? E : 0) | (dl.y > 0 && ex ? N : 0) | (dl.y < 3 && ex ? S : 0), 0, 0, 0.26 + 0.2 * act, 0.0);
          else { float r = hf(c, uint(t * 16.0)); bool on = r < 0.2 + 0.5 * act;
            put(on ? (r < 0.15 ? 43 : 5) : 4, 1, on ? 1 : 0, on ? 0.35 + 0.55 * act : 0.15, on ? act : 0.0); }
        }
      } else {                                            // BGA: a ball grid that lights in sweeps
        if ((l.x & 1) == 0 && (l.y & 1) == 0 && l.y >= 4 && l.x >= 2 && l.x <= cw - 2){
          float sw = fract(float(l.x) * 0.06 + float(l.y) * 0.11 - t * 1.4);
          bool on = act > 0.2 && sw < 0.18;
          put(5, 6, on ? 1 : 0, on ? 0.9 : 0.24, on ? 1.0 : 0.0);
        }
      }
    }
    // plated mounting hole and fiducial
    if (!done){
      ivec2 tc = c - tl * TL;
      if (hole(tl) && tc.x >= 1 && tc.x <= 5 && tc.y >= 1 && tc.y <= 3){
        done = true;
        bool bx = tc.x == 1 || tc.x == 5, by = tc.y == 1 || tc.y == 3;
        if (bx || by) put((tc.x > 1 && by ? W : 0) | (tc.x < 5 && by ? E : 0) | (tc.y > 1 && bx ? N : 0) | (tc.y < 3 && bx ? S : 0), 4, 3, 0.34 + 0.1 * heat, 0.15);
        else if (tc == ivec2(3, 2)) put(0, 2, 0, 0.3, 0.0);
      } else if (tc == ivec2(3, 27) && hf(tl, 96u) < 0.5){ done = true; put(E | W | N | S, 2, 0, 0.32, 0.0); }
    }
    // package pins, LEDs
    if (!done && hasChip){
      if (ctype == 1 && (c.x == R.x - 1 || c.x == R.z + 1) && c.y > R.y && c.y < R.w){
        done = true; wire = true;
        float fl = act * step(hf(c, uint(t * 10.0)), 0.35);
        put(c.x < R.x ? E : W, 0, fl > 0.0 ? 1 : 0, 0.3 + 0.6 * fl, fl);
      } else if (c.x == R.z + (ctype == 1 ? 3 : 2) && c.y >= R.y + 1 && c.y <= R.y + 5 && ((c.y - R.y) & 1) == 1){
        done = true;
        int li = (c.y - R.y) / 2;
        float rate = 1.5 + float(li) * 1.7 + float(ch & 3u);
        bool on = hf(ivec2(int(t * rate), li), ch) < 0.55 + 0.4 * act;
        int lp = li == 0 ? 1 : (li == 1 ? 2 : (actAt(ch, t) > 0.5 ? 3 : 4));
        put(0, 3, on ? lp : 0, on ? 0.95 : 0.14, on ? 1.0 : 0.0);
      }
    }

    // the signal net
    ivec2 b = fdiv(c, SP);
    int m = 0, deg = 0;
    ivec2 P0, PL, PR, PU, PD; int r0, rL, rR, rU, rD;
    bool n0 = node(b, P0, r0);
    if (!done){
      bool nL = node(b + ivec2(-1, 0), PL, rL), nR = node(b + ivec2(1, 0), PR, rR);
      bool nU = node(b + ivec2(0, -1), PU, rU), nD = node(b + ivec2(0, 1), PD, rD);
      ivec2 bL = b + ivec2(-1, 0), bU = b + ivec2(0, -1);
      bool eL = nL && n0 && !sameChip(bL, rL, b, r0), eR = n0 && nR && !sameChip(b, r0, b + ivec2(1, 0), rR);
      bool eU = nU && n0 && !sameChip(bU, rU, b, r0), eD = n0 && nD && !sameChip(b, r0, b + ivec2(0, 1), rD);
      float LL = float(P0.x - PL.x), LR = float(PR.x - P0.x);
      float LU = float(P0.y - PU.y + abs(P0.x - PU.x)), LD = float(PD.y - P0.y + abs(PD.x - P0.x));
      int mm; float s; int kk;
      for (int q = 0; q < 4 * uK; q++){                   // left, right, up, down
        if (!(q == 0 ? eL : q == 1 ? eR : q == 2 ? eU : eD)) continue;
        bool hz = q < 2, prev = (q & 1) == 0, hit;
        ivec2 eb = prev ? (hz ? bL : bU) : b, A = q == 0 ? PL : (q == 2 ? PU : P0), B = q == 1 ? PR : (q == 3 ? PD : P0);
        uint eh = hp(eb, hz ? 41u : 42u);
        if (hz) hit = pathR(c, A, B, eh, mm, s, kk); else hit = pathD(c, A, B, eh, mm, s);
        if (hit) edge(mm, s, q == 0 ? LL : (q == 1 ? LR : (q == 2 ? LU : LD)), eh, eb, hz ? 21u : 22u, hz ? 0.42 : 0.3, A, B, m, pv, wv, hd, flt);
      }
      if (n0 && c == P0){
        deg = int(eL && alive(bL, 21u, 0.42, LL)) + int(eR && alive(b, 21u, 0.42, LR)) + int(eU && alive(bU, 22u, 0.3, LU)) + int(eD && alive(b, 22u, 0.3, LD));
      }
      // stubs along DIP / BGA edges
      if (hasChip && c.x > R.x && c.x < R.z && ((c.x - R.x) & 1) == 0){
        if (c.y == R.y - 1) m |= S;
        if (c.y == R.w + 1) m |= N;
      }
      float kt = 0.17 + 0.27 * heat;
      if (n0 && c == P0 && (deg > 0 || r0 != 0)){
        if (r0 == 1) m |= S; if (r0 == 2) m |= N;
        done = true; wire = true;
        put(m, r0 != 0 ? 3 : (deg == 2 ? 0 : 2), 0, kt + 0.16, 0.0);
      } else if (m != 0){
        done = true; wire = true;
        put(m, 0, 0, kt, 0.0);
        // passives sit on long straight runs: resistors, caps, a ferrite
        if (eR && c.y == P0.y && pathR(c, P0, PR, hp(b, 41u), mm, s, kk) && kk - P0.x >= 8 && hf(b, 91u) < 0.5){
          int j = c.x - P0.x - 3, ty = int(hp(b, 92u) % 3u);
          if (j >= 0 && j < 3){
            int g = ty == 0 ? (j == 0 ? 91 : (j == 1 ? 61 : 93)) : ty == 1 ? (j == 0 ? 93 : (j == 1 ? 32 : 91)) : (j == 0 ? 40 : (j == 1 ? 35 : 41));
            if (g == 32) put(W | E, 0, 0, 0.0, 0.0); else put(g, 1, 0, kt + 0.14, 0.0);
          }
        }
      } else if (eR && c.y == P0.y - 1 && hf(b, 91u) < 0.5){
        // silkscreen refdes above a passive
        int dy = PR.y - P0.y, kk2 = P0.x + 1 + int(hp(b, 41u) % uint(max(1, PR.x - P0.x - abs(dy) - 1)));
        int j = c.x - P0.x - 3, ty = int(hp(b, 92u) % 3u);
        if (kk2 - P0.x >= 8 && alive(b, 21u, 0.42, LR) && j >= 0 && j < 3){
          done = true;
          put(j == 0 ? (ty == 0 ? 82 : ty == 1 ? 67 : 76) : decd(int(hp(b, 93u) % 99u), j - 1, 2), 1, 0, 0.17, 0.0);
        }
      } else if (n0 && deg == 1 && c.y == P0.y && (c.x == P0.x + 2 || c.x == P0.x + 3) && hf(b, 51u) < 0.55 && !(eR && alive(b, 21u, 0.42, LR))){
        done = true;                                      // test-point readout beside a terminal pad
        put(hexc(hp(b, uint(floor(t * 1.5 + hf(b, 52u) * 9.0)) + uint(c.x))), 1, 0, 0.3 + 0.15 * heat, 0.0);
      }
    }

    // data and power buses
    if (!done){
      uint bh = hp(ivec2(0, tl.y), 61u);
      if (hf(ivec2(1, tl.y), 60u) < 0.75){
        bool pwr = (bh & 7u) == 0u;
        int nl = pwr ? 2 : 3 + int((bh >> 3) % 3u), lane, mm; bool end;
        if (bus(c.x, c.y, tl.y * 30 + 13 + int((bh >> 6) % 4u), nl, 40, tl.y, 62u, mm, lane, end)){
          done = true; wire = true;
          if (pwr){
            float fl = 0.5 + 0.5 * sin(float(c.x) * 0.25 - t * 4.0);
            put(mm, end ? 3 : 4, 3, 0.2 + 0.08 * fl + 0.12 * heat, 0.25 + 0.25 * fl);
          } else {
            put(mm, end ? 2 : 0, 0, 0.13 + 0.12 * heat, 0.0);
            float v = 16.0 + float(bh % 8u), ph = float((bh >> 12) % 97u);
            float x = t * v - float(c.x) + ph, d = mod(x, 26.0);
            if (d < 9.0 && hf(ivec2(int(floor((t - float(c.x) / v) / 2.3)), tl.y), 64u) < 0.35){
              int wid = int(floor(x / 26.0));
              if ((hp(ivec2(wid, lane), bh) & 1u) == 1u){ float f = 1.0 - d / 9.0; put(gi, blk, 2, 0.35 + 0.6 * f, 0.6 + 0.4 * f); }
            }
          }
        }
      }
      uint vh = hp(ivec2(tl.x, 0), 65u);
      if (!done && hf(ivec2(tl.x, 1), 66u) < 0.55){
        int nl = 2 + int(vh % 3u), lane, mm; bool end;
        if (bus(c.y, c.x, tl.x * 72 + 61 + int((vh >> 3) % 4u), nl, 12, tl.x, 67u, mm, lane, end)){
          done = true; wire = true;
          put(tmask(mm), end ? 2 : 0, 0, 0.13 + 0.12 * heat, 0.0);
          float v = 8.0 + float(vh % 5u), x = t * v - float(c.y) + float((vh >> 9) % 53u), d = mod(x, 16.0);
          if (d < 5.0 && (hp(ivec2(int(floor(x / 16.0)), lane), vh) & 3u) == 0u){ float f = 1.0 - d / 5.0; put(gi, blk, 5, 0.3 + 0.6 * f, 0.5 + 0.5 * f); }
        }
      }
    }
    // inner copper layer, dotted and dim, seen between the top traces
    if (!done){
      ivec2 c2 = c + ivec2(5, 3), b2 = fdiv(c2, SP2);
      uint h0 = hp(b2, 81u), hr = hp(b2 + ivec2(1, 0), 81u), hdn = hp(b2 + ivec2(0, 1), 81u), hl = hp(b2 - ivec2(1, 0), 81u), hu = hp(b2 - ivec2(0, 1), 81u);
      ivec2 Q0 = b2 * SP2 + ivec2(2 + int(h0 % 12u), 1 + int((h0 >> 8) % 6u));
      ivec2 QR = (b2 + ivec2(1, 0)) * SP2 + ivec2(2 + int(hr % 12u), 1 + int((hr >> 8) % 6u));
      ivec2 QD = (b2 + ivec2(0, 1)) * SP2 + ivec2(2 + int(hdn % 12u), 1 + int((hdn >> 8) % 6u));
      ivec2 QL = (b2 - ivec2(1, 0)) * SP2 + ivec2(2 + int(hl % 12u), 1 + int((hl >> 8) % 6u));
      ivec2 QU = (b2 - ivec2(0, 1)) * SP2 + ivec2(2 + int(hu % 12u), 1 + int((hu >> 8) % 6u));
      int m2 = 0, mm, kk; float s, best = 0.0;
      if (hf(b2, 82u) < 0.55 && pathR(c2, Q0, QR, h0, mm, s, kk)){ m2 |= mm; best = max(best, traffic(s, h0 ^ 7u)); }
      if (hf(b2 - ivec2(1, 0), 82u) < 0.55 && pathR(c2, QL, Q0, hl, mm, s, kk)){ m2 |= mm; best = max(best, traffic(s, hl ^ 7u)); }
      if (hf(b2, 83u) < 0.4 && pathD(c2, Q0, QD, h0, mm, s)){ m2 |= mm; best = max(best, traffic(s, h0 ^ 9u)); }
      if (hf(b2 - ivec2(0, 1), 83u) < 0.4 && pathD(c2, QU, Q0, hu, mm, s)){ m2 |= mm; best = max(best, traffic(s, hu ^ 9u)); }
      if (m2 != 0){ done = true; put(m2, 5, best > 0.0 ? 5 : 0, 0.09 + 0.06 * heat + 0.3 * best, 0.5 * best); }
    }
    // silkscreen labels
    if (!done){
      ivec2 lt = fdiv(c, ivec2(36, 10)); uint lh = hp(lt, 97u);
      ivec2 an = lt * ivec2(36, 10) + ivec2(2 + int(lh % 14u), 2 + int((lh >> 4) % 6u));
      int sr = 48 + int((lh >> 8) % 16u), L = strc(sr, 31), j = c.x - an.x;
      if (((lh >> 16) & 255u) < 80u && c.y == an.y && j >= 0 && j < L){ done = true; put(strc(sr, j), 1, 0, 0.15 + 0.06 * heat, 0.0); }
    }
    // substrate: copper pour hatch, isotherms, the dot grid; the probe crosshair
    if (!done){
      float pour = fbm(p * 0.5 + vec2(7.3, 2.1));
      int px = int(floor(uPtrS.x)), py = int(floor(uPtrS.y));
      if (uPtrS.x > -1000.0 && sc.y == py && (sc.x & 1) == 0 && abs(sc.x - px) > 2) put(45, 1, 1, 0.1, 0.25);
      else if (uPtrS.x > -1000.0 && sc.x == px && (sc.y & 1) == 0 && abs(sc.y - py) > 1) put(124, 1, 1, 0.1, 0.25);
      else if (pour > 0.6){
        int hm = (((c.x + c.y) % 5) == 0 ? (NE | SW) : 0) | (((c.x - c.y + 1000) % 5) == 0 ? (NW | SE) : 0);
        if (hm != 0) put(hm, 0, 0, 0.045 + 0.05 * heat, 0.0);
        else if (pour < 0.62) put(4, 1, 0, 0.1, 0.0);
      } else if (hot > 0.22 && hf(c, uint(t * 8.0)) < 0.35 + 0.5 * hot){
        // heat shimmer: dithered shading that boils around a busy package
        int s = int(clamp((hot - 0.22) * 3.4 + hf(c, uint(t * 6.0)) * 0.6, 0.0, 2.99));
        put(s, 6, s == 2 ? 4 : 3, 0.06 + 0.07 * float(s) + 0.05 * hot, 0.35 * hot);
      } else if (hexCell(c, heat, t, hxg, hxk, hxa)){
        put(hxg, 1, hxa > 0.0 ? 1 : 0, hxk, hxa);
      } else if (ce < 0.36 * gl && heat > 0.12){
        float a = atan(-gr.x, gr.y), q = mod(floor(a / 0.7853982 + 0.5), 4.0);
        int hotc = hot > 0.35 ? 3 : 0;
        put(q == 0.0 ? (E | W) : q == 1.0 ? (NW | SE) : q == 2.0 ? (N | S) : (NE | SW), 0, hotc, 0.05 + 0.09 * heat + 0.12 * hot, 0.4 * hot);
      } else if ((c.x % 3) == 0 && (c.y & 1) == 0) put(4, 1, 0, 0.035 + 0.11 * heat * heat, 0.0);
    }

    // ---- dynamics over the layers ----
    if (wire){
      if (hot > 0.25 && pal == 0 && acc < 0.1){ pal = 3; acc = 0.4 * hot; k += 0.1 * hot; }
      if (pv > 0.0){ k = max(k, 0.32 + 0.68 * pv * pv); acc = max(acc, 0.55 + 0.45 * pv); if (pal == 0 || pal == 3) pal = 1; }
      if (wv > 0.0){ k = max(k, 0.35 + 0.65 * wv); acc = max(acc, wv); pal = 1; }
      if (hd > 0.0){ k = max(k, 0.5 + 0.5 * hd); acc = max(acc, hd); pal = hd > 0.7 ? 0 : 1; }
      if (hd < 0.0){ gi = scram(c); blk = 1; k = 0.55; acc = 0.4; pal = 1; }
      if (flt > 0.0){ pal = 4; k = 0.75; acc = 1.0; if (hf(c, uint(t * 20.0)) < 0.25){ gi = 42; blk = 1; } }
    }
    give(wire, live);
  }`;

  const PANEL = LIB + `
  void main(){
    ivec2 sc = ivec2(gl_FragCoord.xy), c = sc + uC0, l;
    tearing(sc, c);
    if (probe(sc, l) || !panel(c)) discard;
    give(false, true);
  }`;

  const FX = LIB + `
  void main(){
    ivec2 sc = ivec2(gl_FragCoord.xy), c = sc + uC0, pl;
    float t = uT; tearing(sc, c);
    bool wire, live, prb = probe(sc, pl);
    take(texelFetch(uIn, sc, 0), wire, live);
    // ---- breaches: a fault blooms, corrupts the board red, then a repair front patches it ----
    for (int i = 0; i < 4 * uK; i++){
      vec4 Z = uZ[i], Y = uZb[i];
      float age = t - Z.w, D = Y.x;
      if (prb || Z.z <= 0.0 || age < 0.0 || age > D + 2.6) continue;
      vec2 dz = (vec2(c) - Z.xy) * vec2(1.0, uAsp);
      float rd = length(dz);
      if (rd > Z.z * 2.4 + 46.0) continue;
      uint zs = uint(Y.y);
      float u = age / D;
      int id = int(zs & 65535u);
      ivec2 zc = ivec2(floor(Z.xy));
      ivec2 tp = zc + ivec2(-11 + int(zs % 7u), -3 - int((zs >> 3) % 3u));   // the error readout
      int tj = c.x - tp.x, tl = c.y - tp.y;
      // the readout header outlives the fault: FAULT, then REPAIR nn%, then [ OK ] PATCHED
      if (tl == 0 && tj >= 0 && tj < 24){
        int row = u < 0.6 ? 72 : (age < D ? 73 : 74), L = strc(row, 31), ch = 0;
        if (tj < L) ch = strc(row, tj);
        else if (tj < L + 4) ch = hexd(uint(id), tj - L, 4);
        else if (row == 73 && tj >= L + 5 && tj < L + 8) ch = decd(int(clamp((u - 0.6) / 0.36, 0.0, 1.0) * 100.0), tj - L - 5, 3);
        else if (row == 73 && tj == L + 8) ch = 37;
        int typed = int(age * 34.0);
        if (ch != 0 && ch != 32 && tj < typed){
          float fade = age > D ? 1.0 - (age - D) / 2.6 : 1.0;
          bool red = row == 72;
          if (red && hf(c, uint(t * 14.0)) < 0.05) ch = scram(c);
          put(ch, 1, red ? 4 : 1, (red ? 0.7 + 0.25 * step(0.5, fract(t * 2.2)) : 0.8) * fade, fade);
          gi = ch; live = true;
          continue;
        }
      }
      if (age > D) continue;
      bool plate = false;
      // the readout sits on a cleared, red-framed plate while the fault is open
      if (u > 0.06 && !(u > 0.62 && dot(dz, vec2(cos(Y.z), sin(Y.z))) / (Z.z * 1.9) < mix(-1.25, 1.25, smoothstep(0.62, 0.97, u)))
          && tj >= -2 && tj <= 25 && tl >= -1 && tl <= 5 && !(tl == 0 && tj >= 0 && tj < 24 && age * 34.0 > float(tj))){
        bool bx = tj == -2 || tj == 25, by = tl == -1 || tl == 5;
        if (bx || by){
          int m = (tj > -2 && by ? W : 0) | (tj < 25 && by ? E : 0) | (tl > -1 && bx ? N : 0) | (tl < 5 && bx ? S : 0);
          float fl = hf(ivec2(id, 0), uint(t * 6.0));
          put(m, 0, 4, (bx && by) ? 0.75 : 0.32 + 0.2 * fl, 0.5);
          live = true; continue;
        }
        gi = 0; blk = 0; k = 0.0; acc = 0.0; plate = true;
      }
      float grow = smoothstep(0.0, 0.28, u) * (1.0 - 0.06 * sin(t * 3.0 + Y.y));
      float edge = Z.z * grow * (0.62 + 0.75 * fbm(dz / 6.5 + vec2(Y.y * 0.37, t * 0.12)));
      vec2 dir = vec2(cos(Y.z), sin(Y.z));
      float sp = dot(dz, dir) / (Z.z * 1.9), rp = mix(-1.25, 1.25, smoothstep(0.62, 0.97, u));
      bool fixd = u > 0.62 && sp < rp;
      float fb = 1.0 - abs(sp - rp) * 14.0;            // the repair front
      float zk = clamp((edge - rd) / 4.0, 0.0, 1.0);    // depth inside the fault
      // spawn: a red shock ring rolls out once
      if (age < 1.2){
        float b = 1.0 - abs(rd - age * 44.0) / 2.2;
        if (b > 0.0 && (gi != 0 || blk >= 2)){ pal = 4; k = max(k, 0.4 + 0.5 * b); acc = max(acc, b * (1.0 - age / 1.2)); }
      }
      // the repair front: a mint band decoding the board back as it passes
      if (u > 0.62 && fb > 0.0 && rd < edge + 3.0){
        if (hf(c, uint(t * 30.0)) < 0.45 * fb){ gi = scram(c); blk = 1; }
        pal = 1; k = max(k, 0.45 + 0.5 * fb); acc = max(acc, fb);
        continue;
      }
      if (fixd){                                         // just patched: a mint afterglow on the copper
        float ag = 1.0 - (rp - sp) * 3.0;
        if (ag > 0.0 && rd < edge + 2.0 && (wire || blk >= 2) && gi != 0){ pal = 1; acc = max(acc, 0.7 * ag); k = max(k, k + 0.25 * ag); }
        continue;
      }
      // fault text: lines of red log typing in beside the header
      if (tl >= 1 && tl <= 4 && tj >= 0 && tj < 24 && u > 0.08){
        int ch = 0;
        if (tl == 4){                                    // a corrupted hexdump row
          int b = tj / 3, q = tj % 3;
          uint hv = hp(ivec2(b, id), zs ^ uint(t * 3.0));
          if (q < 2 && b < 7) ch = (hv & 7u) == 0u ? (q == 0 ? 68 : 69) : hexd(hv >> 4, q, 2);
        } else {
          int row = 75 + int(hp(ivec2(tl, id), 433u) % 16u), L = strc(row, 31);
          if (tj < L) ch = strc(row, tj);
        }
        int typed = int((age - 0.08 * D) * 30.0) - (tl - 1) * 10;
        if (ch != 0 && ch != 32 && tj < typed){
          float fl = hf(ivec2(tl, id), uint(t * 9.0));
          if (hf(c, uint(t * 12.0)) < 0.07) ch = scram(c);
          put(ch, 1, 4, 0.48 + 0.28 * fl, 0.55 + 0.35 * fl);
          live = true;
          continue;
        }
      }
      if (plate) continue;
      // cracks: red lines torn through the zone and out past its edge
      bool crack = false;
      float hr = hf(ivec2(c.y, id), 401u), hc = hf(ivec2(c.x, id), 402u);
      float reach = (edge * 1.5 + 3.0) * (1.0 - smoothstep(0.62, 0.9, u));   // cracks heal with the repair
      if (u > 0.05 && hr < 0.085 && abs(dz.y) < edge * 1.15 && abs(dz.x) < reach * (0.5 + hr * 4.0) && ((c.x * 3 + int(t * 26.0)) % 11) < 8){
        float f = 1.0 - abs(dz.x) / (reach * (0.5 + hr * 4.0));
        put(E | W, hr < 0.025 ? 4 : 0, 4, 0.3 + 0.5 * f, f); crack = true;
      } else if (u > 0.1 && hc < 0.028 && abs(dz.x) < edge * 1.1 && abs(dz.y) < reach * 0.8 && ((c.y + int(t * 14.0)) % 6) < 4){
        float f = 1.0 - abs(dz.y) / (reach * 0.8);
        put(N | S, 0, 4, 0.28 + 0.45 * f, f); crack = true;
      }
      if (crack) continue;
      if (zk > 0.0){
        float fl = hf(c, uint(t * 11.0) + zs);
        if (wire || blk >= 2 || (blk == 0 && gi != 0) || blk == 4 || blk == 5){
          pal = 4; k = max(k * 1.4, 0.32 + 0.4 * fl * zk); acc = max(acc, 0.55 + 0.4 * zk);
          if (fl < 0.1 * zk) gi = 0;                     // open circuit
          else if (fl > 1.0 - 0.14 * zk){ gi = scram(c); blk = 1; }
        } else if (blk == 1 && gi > 32){
          if (fl < 0.5){ gi = scram(c); }
          pal = 4; k = max(k, 0.3 + 0.3 * fl); acc = max(acc, 0.6);
        } else if (fl < 0.2 * zk){
          put(scram(c), 1, 4, 0.1 + 0.22 * fl * 5.0 * zk, 0.35 * zk);
        } else if (fl < 0.42 * zk){
          int s2 = int(fl * 7.0) % 3;
          put(s2, 6, 4, 0.05 + 0.05 * float(s2), 0.25 * zk);
        }
      } else if (rd < edge + 1.6 && edge > 1.0){         // a sparking rim
        float fl = hf(c, uint(t * 20.0));
        if (fl < 0.35){ put(fl < 0.12 ? 42 : (fl < 0.24 ? 120 : 35), 1, 4, 0.55 + fl, 0.9); }
      } else if (wire && rd < edge + 16.0 && u < 0.62){  // infection: red pulses running in along the copper
        float m = mod(rd + t * 13.0, 8.0);
        if (m < 1.6){ float f = (1.0 - m / 1.6) * (1.0 - (rd - edge) / 16.0); pal = 4; k = max(k, 0.3 + 0.5 * f); acc = max(acc, f); }
      }
    }
    give(wire, live);
  }`;

  const POST = LIB + `
  void main(){
    ivec2 sc = ivec2(gl_FragCoord.xy), c = sc + uC0;
    float t = uT, tear = tearing(sc, c);
    bool wire, live;
    take(texelFetch(uIn, sc, 0), wire, live);
    vec2 dv = (vec2(c) - uPtr) * vec2(1.0, uAsp);
    float pd = length(dv);
    if (pd < 22.0){
      float f = 1.0 - pd / 22.0;
      // the glow under the cursor, at half the strength it had (user, 2026-12-20)
      if (wire || live){ k += 0.15 * f; acc = max(acc, 0.275 * f); if (pal == 0) pal = 1; }
      else k += 0.03 * f;
      if (wire && abs(pd - mod(t * 18.0, 22.0)) < 0.8){ k = max(k, 0.4); acc = max(acc, 0.5); pal = 1; }
    }
    for (int i = 0; i < 4 * uK; i++){
      float age = uCT - uClk[i].z;                   // click rings run on exact time, not the 15 Hz tick
      if (age < 0.0 || age > 1.9) continue;
      float rd = length((vec2(c) - uClk[i].xy) * vec2(1.0, uAsp)), fa = 1.0 - age / 1.9;
      float band = 1.0 - abs(rd - age * 72.0) / 3.0;
      if (band > 0.0){
        if (wire || live){ k = max(k, mix(k, 0.6 + 0.4 * band, fa)); acc = max(acc, band * fa); pal = 1; }
        else if (blk == 1 && gi == 4){ k += 0.25 * band * fa; acc = max(acc, 0.6 * band * fa); pal = 1; }
      }
    }
    float by0 = mod(t * 5.0, uG.y + 50.0) - 25.0;
    if (abs(float(sc.y) - by0) < 1.5 && (wire || live)) k *= 1.5;
    if (tear > 0.0 && (gi != 0 || blk >= 2)){ acc = max(acc, 0.6); k *= 1.25; pal = pal == 0 ? 2 : pal; }
    give(wire, live);
  }`;

  const GLOW = `#version 300 es
  precision highp float; precision highp int;
  uniform highp sampler2D uIn; uniform vec3 uPal[6];
  out vec4 o;
  void main(){
    vec4 d = texelFetch(uIn, ivec2(gl_FragCoord.xy), 0);
    int a = int(d.a * 255.0 + 0.5);
    vec3 pc = uPal[(a >> 3) & 7], hi = clamp(mix(vec3(dot(pc, vec3(0.3, 0.59, 0.11))), pc, 2.2) * 1.15, 0.0, 1.0);
    o = vec4(hi * d.b * d.g * (d.r > 0.0 || (a & 7) >= 2 ? 1.0 : 0.0), 1.0);
  }`;

  // The still's cells (public/board/cells-*.gz), repeated like the still itself, brought to life with
  // little more than a phase per row and per column: packets along the copper, LEDs, turning digits
  const PRE = `#version 300 es
  precision highp float; precision highp int;
  uniform highp usampler2D uStill; uniform ivec2 uC0; uniform float uT, uFade;
  out vec4 o;
  uint hh(uint x){ x ^= x >> 16; x *= 0x7FEB352Du; x ^= x >> 15; x *= 0x846CA68Bu; x ^= x >> 16; return x; }
  void main(){
    ivec2 c = ivec2(gl_FragCoord.xy) + uC0, z = textureSize(uStill, 0), q = c - ivec2(4000, 600);
    if (float(hh(uint(c.x * 7919 + c.y * 131)) >> 16) < uFade * 65536.0) discard;   // it gives way to the board cell by cell
    uvec4 d = texelFetch(uStill, ((q % z) + z) % z, 0);
    int gi = int(d.r), a = int(d.b), blk = a & 7, pal = (a >> 3) & 7, kind = a >> 6;
    float k = float(d.g >> 2) / 12.0, acc = float(d.g & 3u) / 3.0, on = smoothstep(0.0, 0.8, uT);
    if (kind == 1 && gi > 0){
      bool up = (gi & 17) == 0;                          // no arm to the east or the west: a run down the board
      uint h = hh(uint(up ? c.x * 2 + 1 : c.y * 2));
      float v = 7.0 + float(h & 15u), x = float(up ? c.y : c.x) * (((h >> 4) & 1u) == 1u ? 1.0 : -1.0);
      float at = mod(uT * v - x + float((h >> 5) & 255u), 46.0 + float((h >> 13) & 31u));
      if (at < 8.0){ float f = (1.0 - at / 8.0) * on; k = max(k, 0.32 * on + 0.68 * f * f); acc = max(acc, f); if (pal == 0) pal = 1; }
    } else if (blk == 3 && kind != 1){
      if ((hh(uint(c.x * 131 + c.y * 7919) ^ uint(uT * 3.0)) & 3u) == 0u){ k = mix(k, 0.3, on); acc *= 1.0 - on; }
    } else if (blk == 1 && kind == 0 && ((gi >= 48 && gi <= 57) || (gi >= 65 && gi <= 70)) && k < 0.2){
      uint h = hh(uint(c.x * 131 + c.y * 7919) ^ uint(uT * 2.0));
      if ((h & 7u) == 0u && on > 0.5){ uint g = (h >> 8) & 15u; gi = int(g < 10u ? 48u + g : 55u + g); }
    }
    o = vec4(float(gi) / 255.0, k, acc, float(blk | (pal << 3) | (kind << 6)) / 255.0);
  }`;

  const RAST = `#version 300 es
  precision highp float; precision highp int;
  uniform highp sampler2D uCells, uGlow, uFont;
  uniform ivec2 uCell; uniform vec2 uInvCell, uTex, uVp, uSub; uniform float uInvBit, uDim, uSig; uniform vec3 uPal[6], uBg;
  out vec4 o;
  void main(){
    vec2 pf = vec2(gl_FragCoord.x, uVp.y - gl_FragCoord.y) + uSub;
    ivec2 px = ivec2(floor(pf));
    // px + 0.5 sits half a pixel from any cell edge, so a float multiply floors to the same cell as an int divide
    vec2 pc = vec2(px) + 0.5;
    ivec2 cell = ivec2(pc * uInvCell), l = px - cell * uCell, bt = ivec2((vec2(l) + 0.5) * uInvBit);
    vec4 d = texelFetch(uCells, cell, 0);
    int gi = int(d.r * 255.0 + 0.5), a = int(d.a * 255.0 + 0.5), blk = a & 7, pal = (a >> 3) & 7;
    float on = 0.0;
    if ((gi > 0 || blk >= 2) && bt.x < 6 && bt.y < 10) on = texelFetch(uFont, ivec2(gi * 6 + bt.x, blk * 10 + bt.y), 0).r;
    vec3 p = uPal[pal], hi = clamp(mix(vec3(dot(p, vec3(0.3, 0.59, 0.11))), p, 2.2) * 1.15, 0.0, 1.0);
    vec3 ink = mix(uPal[0], hi, clamp(d.b * 1.15, 0.0, 1.0));
    ink = mix(ink, vec3(1.0), smoothstep(0.86, 1.0, d.g) * 0.8);
    vec3 col = ink * d.g * on;
    // bloom: made once per tick on a grid twice as fine as the cells (BLOOM), read here with one
    // bilinear fetch; it is smooth at that scale, so this is the per-pixel sum to within a level
    vec2 uv = pc * uInvCell / uTex;
    col += texture(uGlow, uv).rgb;
    vec2 v = gl_FragCoord.xy / uVp - 0.5;
    col *= (1.0 - 0.55 * dot(v, v)) * uDim;
    o = vec4(uBg + col * (1.0 - uBg), 1.0);
  }`;

  // the bloom of the emitted-light target: two mips, a tight halo and a wide haze. Per pixel that was
  // two trilinear reads at every one of a screen's pixels, close to half the cost of a frame; it
  // changes only with the cells, and only over several cells, so it is made here once per tick
  const BLOOM_K = 2;
  const BLOOM = `#version 300 es
  precision highp float;
  uniform highp sampler2D uGlow; uniform vec2 uBs; uniform float uSig;
  out vec4 o;
  void main(){
    vec2 uv = gl_FragCoord.xy / uBs;
    o = vec4(textureLod(uGlow, uv, 1.2).rgb * 0.38 + textureLod(uGlow, uv, 3.0).rgb * (0.45 + 0.25 * uSig), 1.0);
  }`;

  // live(): the first frame is on the canvas, so the page can fade its still away
  function make(canvas, live) {
    const gl = canvas.getContext("webgl2", { alpha: false, antialias: false, depth: false, stencil: false, preserveDrawingBuffer: false, powerPreference: "low-power" });
    if (!gl) return null;
    const st = { w: 1, h: 1, cols: 1, rows: 1, bit: 1, cw: 6, ch: 10, dpr: 1, scroll: 0, c0: [0, 0], sub: [0, 0] };
    const look = { pal: [0.6, 0.63, 0.66, 0.5, 0.82, 0.55, 0.45, 0.72, 0.98, 0.9, 0.62, 0.36, 0.98, 0.36, 0.44, 0.68, 0.56, 0.98], bg: [0, 0, 0], sig: 1, rm: false, lowp: false };
    const ptrCss = [-1e4, -1e4], ptr = [-1e4, -1e4], ptrS = [-1e4, -1e4], clk = new Float32Array(12).fill(-99);
    const fail = (err) => { if (worker) G.postMessage({ t: "fail", why: String(err && err.message || err) }); else console.warn("board:", err); };
    // two groups of programs: the starters are small and draw the moving still, the rest is the board
    let preP, posP, gloP, bloP, rasP, basP, panP, fxP, starters, rest, stage, joined, nextAt, bornAt;
    let still, stillTex, base, over, tex, glow, bloom, spare, font, str, vao, lin, bil, ci = 0;
    // the clock starts with the first frame, so the board begins exactly where the still left it
    let T0 = performance.now(), begun = false, fence = null;
    // With KHR_parallel_shader_compile the driver compiles beside the page and the board polls until it
    // is done; without it a status check waits, so programs are made one at a time, with air between
    const par = gl.getExtension("KHR_parallel_shader_compile");
    const prog = (fs) => {
      const mk = (ty, s) => { const o = gl.createShader(ty); gl.shaderSource(o, s); gl.compileShader(o); return o; };
      const p = gl.createProgram(), vs = mk(gl.VERTEX_SHADER, VS), fsh = mk(gl.FRAGMENT_SHADER, fs);
      gl.attachShader(p, vs); gl.attachShader(p, fsh); gl.linkProgram(p);
      const check = () => {
        if (gl.getProgramParameter(p, gl.LINK_STATUS) || gl.isContextLost()) return;
        throw new Error(gl.getShaderInfoLog(fsh) || gl.getShaderInfoLog(vs) || gl.getProgramInfoLog(p));
      };
      const c = new Map();
      return { p, check, warm: false, done: () => !par || gl.getProgramParameter(p, par.COMPLETION_STATUS_KHR), u: (n) => (c.has(n) ? c.get(n) : (c.set(n, gl.getUniformLocation(p, n)), c.get(n))) };
    };
    const r8 = (w, h, data) => {
      const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.R8, w, h, 0, gl.RED, gl.UNSIGNED_BYTE, data); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 4);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
      return t;
    };
    const build = () => {
      preP = prog(PRE); posP = prog(POST); gloP = prog(GLOW); bloP = prog(BLOOM); rasP = prog(RAST);
      starters = [preP, posP, gloP, bloP, rasP]; rest = null; stage = 0; joined = -9; nextAt = 0; bornAt = performance.now();
      vao = gl.createVertexArray(); stillTex = null;
      [base, over, tex, glow, bloom, spare] = Array.from({ length: 6 }, () => ({ t: gl.createTexture(), f: gl.createFramebuffer() }));
      aim(spare, 1, 1, gl.NEAREST);
      font = r8(AW, AH, atlas()); str = r8(32, STR.length, strTex());
      lin = gl.createSampler();
      gl.samplerParameteri(lin, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.samplerParameteri(lin, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.samplerParameteri(lin, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.samplerParameteri(lin, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      bil = gl.createSampler();
      gl.samplerParameteri(bil, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.samplerParameteri(bil, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.samplerParameteri(bil, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.samplerParameteri(bil, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      alloc();
    };
    const aim = (to, w, h, filter) => {
      gl.bindTexture(gl.TEXTURE_2D, to.t);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, filter); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, filter);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      gl.bindFramebuffer(gl.FRAMEBUFFER, to.f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, to.t, 0);
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    };
    const alloc = () => {
      for (const to of [base, over, tex, glow]) aim(to, st.cols, st.rows, gl.NEAREST);
      gl.generateMipmap(gl.TEXTURE_2D);
      aim(bloom, st.cols * BLOOM_K, st.rows * BLOOM_K, gl.LINEAR);
    };
    // what can be drawn: 0 nothing yet, 1 the moving still, 2 the board
    const advance = (now) => {
      if (stage === 0 && starters.every((x) => x.done())) {
        for (const x of starters) x.check();
        if (still && !look.rm) {
          stillTex = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, stillTex);
          gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8UI, still.w, still.h, 0, gl.RGBA_INTEGER, gl.UNSIGNED_BYTE, still.data);
          gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
          stage = 1;
        }
      }
      if (stage === 2 || now < nextAt) return;
      // the rest is compiled once the still moves, or at once when there is no still to move
      if (!rest) { if (begun || still === null || look.rm || now - bornAt > 1500) { rest = []; nextAt = now + (begun ? 250 : 0); } return; }
      try {
        while (rest.length < 3) { rest.push(prog([BASE, PANEL, FX][rest.length])); if (!par) { rest[rest.length - 1].check(); nextAt = now + 120; return; } }
        if (!rest.every((x) => x.done())) return;
        // the driver finishes a program at its first draw: one at a time, into a single pixel
        const cold = rest.find((x) => !x.warm);
        if (cold) { cold.check(); cold.warm = true; pass(cold, spare, 0, 0, 1, 1); gl.flush(); nextAt = now + 90; return; }
      } catch (err) {
        if (stage === 0) throw err;
        console.warn("board:", err); nextAt = Infinity; return;   // the moving still is a board too
      }
      if (starters.every((x) => x.done())) { [basP, panP, fxP] = rest; joined = stage ? now : -1e9; stage = 2; dirty = true; }
    };
    // camera: a slow drift across the board, plus scroll parallax at a fifth of the page
    const PAR = 0.22, DRIFT = [1.7, 0.45];
    const place = (el) => {
      const ox = (look.rm ? 0 : el * DRIFT[0]) * st.dpr + 4000 * st.cw, oy = (st.scroll * PAR + (look.rm ? 0 : el * DRIFT[1])) * st.dpr + 600 * st.ch;
      st.c0 = [Math.floor(ox / st.cw), Math.floor(oy / st.ch)];
      st.sub = [ox - st.c0[0] * st.cw, oy - st.c0[1] * st.ch];
      const on = ptrCss[0] > -1e3;
      ptrS[0] = on ? (ptrCss[0] * st.dpr + st.sub[0]) / st.cw : -1e4; ptrS[1] = on ? (ptrCss[1] * st.dpr + st.sub[1]) / st.ch : -1e4;
      ptr[0] = on ? ptrS[0] + st.c0[0] : -1e4; ptr[1] = on ? ptrS[1] + st.c0[1] : -1e4;
    };
    const resize = (cw, chh, dpr) => {
      st.dpr = dpr;
      const w = Math.max(1, Math.round(cw * dpr)), h = Math.max(1, Math.round(chh * dpr)), bit = Math.max(1, Math.round(dpr));
      Object.assign(st, { w, h, bit, cw: 6 * bit, ch: 10 * bit });
      st.cols = Math.ceil(w / st.cw) + 1; st.rows = Math.ceil(h / st.ch) + 1;   // one spare column and row for the sub-cell camera
      canvas.width = w; canvas.height = h;
      if (tex) alloc();
    };
    // breaches: up to four faults alive at once, each placed somewhere on screen when its slot frees up
    const zA = new Float32Array(16), zB = new Float32Array(16), zEnd = [0, 0, 0, 0];
    let zN = 0;
    const breaches = (t) => {
      const slots = st.cols * st.rows > 9000 ? 2 : 1;
      for (let i = 0; i < 4; i++) {
        if (i >= slots) { zA[i * 4 + 2] = 0; continue; }
        if (zEnd[i] === 0) zEnd[i] = 3.5 + i * 6.5 + Math.random() * 3;          // first ones after the intro, staggered
        if (t < zEnd[i]) continue;
        const life = 15 + Math.random() * 10, r = Math.min(st.cols, st.rows * 1.67) * (0.05 + Math.random() * 0.045) + 5;
        let x = 0, y = 0;
        for (let k = 0; k < 12; k++) {                                            // keep clear of the other live faults
          const side = (st.cols - (880 * st.dpr) / st.cw) / 2;                    // favour the margins beside the content column
          x = st.c0[0] + (side > 18 && Math.random() < 0.65 ? (Math.random() < 0.5 ? side * (0.2 + Math.random() * 0.75) : st.cols - side * (0.2 + Math.random() * 0.75)) : st.cols * (0.08 + Math.random() * 0.84)); y = st.c0[1] + st.rows * (0.12 + Math.random() * 0.76);
          let ok = true;
          for (let j = 0; j < 4; j++) if (j !== i && zA[j * 4 + 2] > 0 && t < zEnd[j]) {
            const dx = x - zA[j * 4], dy = (y - zA[j * 4 + 1]) * 1.67;
            if (Math.hypot(dx, dy) < (r + zA[j * 4 + 2]) * 1.6 + 20) ok = false;
          }
          if (ok) break;
          if (k === 11) { x = NaN; }
        }
        if (x !== x) { zEnd[i] = t + 2; zA[i * 4 + 2] = 0; continue; }                     // no clear spot: try again shortly
        zA.set([x, y, r, look.rm ? t - life * 0.45 : t], i * 4); zB.set([life, ((Math.random() * 65535) | 0) + (zN++ % 200) * 65536, Math.random() * 6.2832, 0], i * 4);   // reduced motion: one still frame mid-fault
        zEnd[i] = look.rm ? 1e9 : t + life + 2.6 + 4 + Math.random() * 7;
      }
    };
    let lastC0 = "";
    // one program into one target; `from` is the cells it reads
    const pass = (P, to, t, ct, w, h, from) => {
      const u = P.u;
      gl.bindFramebuffer(gl.FRAMEBUFFER, to.f); gl.viewport(0, 0, w, h); gl.useProgram(P.p);
      // WebGL refuses a draw whose samplers point at the texture being drawn, and an unset sampler points
      // at unit 0: every program's samplers are set, on units of their own
      gl.activeTexture(gl.TEXTURE4); gl.bindTexture(gl.TEXTURE_2D, from ? from.t : null); gl.uniform1i(u("uIn"), 4);
      gl.activeTexture(gl.TEXTURE3); gl.bindTexture(gl.TEXTURE_2D, str); gl.uniform1i(u("uStr"), 3); gl.activeTexture(gl.TEXTURE0);
      gl.uniform1i(u("uK"), 1); gl.uniform2f(u("uG"), st.cols, st.rows); gl.uniform2i(u("uC0"), st.c0[0], st.c0[1]);
      gl.uniform1f(u("uT"), t); gl.uniform1f(u("uCT"), ct); gl.uniform1f(u("uAsp"), 10 / 6); gl.uniform1f(u("uSig"), look.sig);
      gl.uniform2f(u("uPtr"), ptr[0], ptr[1]); gl.uniform2f(u("uPtrS"), ptrS[0], ptrS[1]); gl.uniform3fv(u("uClk"), clk); gl.uniform4fv(u("uZ"), zA); gl.uniform4fv(u("uZb"), zB);
      gl.uniform3fv(u("uPal"), pal());
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    };
    const moving = (to, t, fade) => {
      gl.useProgram(preP.p); gl.activeTexture(gl.TEXTURE5); gl.bindTexture(gl.TEXTURE_2D, stillTex); gl.uniform1i(preP.u("uStill"), 5); gl.uniform1f(preP.u("uFade"), fade);
      pass(preP, to, t, t, st.cols, st.rows);
    };
    // the cells of a tick, up to the pointer and the click rings
    const cells = (t, now) => {
      const { cols, rows } = st;
      if (stage === 1) { moving(over, t, 0); return; }
      breaches(t);
      pass(basP, base, t, t, cols, rows);
      pass(panP, base, t, t, cols, rows);
      const fade = (now - joined) / 900;
      if (stillTex && fade < 1) moving(base, t, Math.max(0, fade));
      pass(fxP, over, t, t, cols, rows, base);
    };
    // and what is quick to redo: pointer, rings on exact time, then the light
    const finish = (t, ct) => {
      pass(posP, tex, t, ct, st.cols, st.rows, over);
      pass(gloP, glow, t, ct, st.cols, st.rows, tex);
      gl.bindTexture(gl.TEXTURE_2D, glow.t); gl.generateMipmap(gl.TEXTURE_2D);
      gl.bindFramebuffer(gl.FRAMEBUFFER, bloom.f); gl.viewport(0, 0, st.cols * BLOOM_K, st.rows * BLOOM_K);
      gl.useProgram(bloP.p);
      gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, glow.t); gl.bindSampler(1, lin); gl.uniform1i(bloP.u("uGlow"), 1);
      gl.uniform2f(bloP.u("uBs"), st.cols * BLOOM_K, st.rows * BLOOM_K); gl.uniform1f(bloP.u("uSig"), look.sig);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      gl.bindSampler(1, null); gl.activeTexture(gl.TEXTURE0);
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      lastC0 = st.c0.join();
    };
    // six colours: circuit grey, signal, trace blue, warm, fault, violet, all from the theme
    const pal = () => look.pal;
    const raster = () => {
      gl.viewport(0, 0, st.w, st.h);
      gl.useProgram(rasP.p); const u = rasP.u;
      gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, tex.t); gl.uniform1i(u("uCells"), 0);
      gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, bloom.t); gl.bindSampler(1, bil); gl.uniform1i(u("uGlow"), 1);
      gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D, font); gl.uniform1i(u("uFont"), 2);
      gl.activeTexture(gl.TEXTURE0);
      gl.uniform2i(u("uCell"), st.cw, st.ch); gl.uniform2f(u("uInvCell"), 1 / st.cw, 1 / st.ch); gl.uniform1f(u("uInvBit"), 1 / st.bit);
      gl.uniform2f(u("uTex"), st.cols, st.rows); gl.uniform2f(u("uVp"), st.w, st.h); gl.uniform2f(u("uSub"), st.sub[0], st.sub[1]);
      gl.uniform3fv(u("uPal"), pal()); gl.uniform1f(u("uSig"), look.sig); gl.uniform1f(u("uDim"), 0.9); gl.uniform3fv(u("uBg"), look.bg);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      gl.bindSampler(1, null);
    };
    // cells tick at 15 Hz (12 on low-power devices): they are discrete, more would repeat. The
    // raster runs at display rate (capped at 60) so the drifting camera glides by whole pixels.
    let tick = -1, dirty = true, id = 0, poll = 0, running = false, lastR = 0;
    const raf = G.requestAnimationFrame ? G.requestAnimationFrame.bind(G) : (f) => setTimeout(() => f(performance.now()), 16);
    const caf = G.cancelAnimationFrame ? G.cancelAnimationFrame.bind(G) : clearTimeout;
    // the raster only changes when the cells tick or the camera crosses a whole device pixel, so an
    // idle frame between ticks costs nothing. Slow devices step down to the low-power cadence.
    let lastKey = "", baseKey = "", slow = 0, lastNow = 0;
    const frame = (now) => {
      if (gl.isContextLost() || st.w < 2) return;                 // not measured yet: a first frame of one pixel would end the still
      const was = stage;
      try { gl.bindVertexArray(vao); advance(now); } catch (err) { running = false; caf(id); fail(err); return; }
      if (!running && stage < 2 && nextAt < Infinity && !poll) poll = setTimeout(() => { poll = 0; frame(performance.now()); }, 50);   // no loop to poll it (reduced motion, a parked page)
      if (!stage) return;
      if (!was) { dirty = true; if (!begun) T0 = now = performance.now(); }
      // issued is not drawn: the driver may still be at the shader when the first draw returns. The still
      // stays until the GPU says that frame is done; then the clock starts over under it, and a ring leaves the hero
      if (!running && fence && gl.getSyncParameter(fence, gl.SYNC_STATUS) !== gl.SIGNALED) { setTimeout(() => frame(performance.now()), 60); return; }
      if (!begun && fence && gl.getSyncParameter(fence, gl.SYNC_STATUS) === gl.SIGNALED) {
        begun = dirty = true; gl.deleteSync(fence); fence = null;
        T0 = now = performance.now(); place(0); clk.set([st.c0[0] + st.cols * 0.5, st.c0[1] + st.rows * 0.3, 0.7]); live?.();
      }
      const el = (now - T0) / 1000, t = look.rm ? 40 : el;
      if (running && lastNow && el > 4) {
        const dt = now - lastNow;
        if (dt < 250) slow = slow * 0.97 + (dt > 26 ? 1 : 0) * 0.03;          // share of frames missing ~40 fps
        if (!look.lowp && slow > 0.5) look.lowp = true;
      }
      lastNow = now;
      const hz = look.lowp ? 12 : 15, tk = Math.floor(t * hz);
      // a click ring moves 72 cells a second: at the tick rate it jumped ~5 cells a step, wider than
      // its own band. While one is alive the cell pass runs every drawn frame with the ring on exact
      // time; everything else still reads the tick time, so the rest of the board is unchanged
      let ring = false;
      if (!look.rm) for (let i = 2; i < 12; i += 3) { const a = el - clk[i]; if (a >= 0 && a <= 1.95) ring = true; }
      if (!dirty && now - lastR < (look.lowp ? 1000 / 30 - 2 : 1000 / 60 - 2)) return;
      place(el);
      const key = (ring ? "r" + now : tk) + "," + st.c0.join() + "," + Math.round(st.sub[0]) + "," + Math.round(st.sub[1]);
      if (!dirty && key === lastKey) return;
      lastR = now; lastKey = key;
      if (ring) {
        // the board once per tick, the rings on it every frame
        const bk = tk + "," + st.c0.join();
        if (bk !== baseKey || dirty) { cells(tk / hz, now); baseKey = bk; }
        finish(tk / hz, el); tick = -1;
      } else if (tk !== tick || st.c0.join() !== lastC0 || dirty) { tick = tk; baseKey = ""; cells(tk / hz, now); finish(tk / hz, tk / hz); }
      raster(); dirty = false;
      if (!begun && !fence) { fence = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0); gl.flush(); if (!running) setTimeout(() => frame(performance.now()), 60); }
    };
    const loop = (now) => { id = raf(loop); frame(now); };
    build();
    const kick = () => { dirty = true; if (!running) frame(performance.now()); };
    return {
      resize(w, h, dpr) { resize(w, h, dpr); kick(); },
      scroll(y) { st.scroll = y; if (!running) kick(); },
      pointer(x, y) { ptrCss[0] = x; ptrCss[1] = y; },
      click(x, y) {
        const el = (performance.now() - T0) / 1000; place(el);
        clk.set([(x * st.dpr + st.sub[0]) / st.cw + st.c0[0], (y * st.dpr + st.sub[1]) / st.ch + st.c0[1], el], (ci++ % 4) * 3);
      },
      still(d) { still = d; kick(); },
      look(l) { Object.assign(look, l); kick(); },
      start() { if (running || look.rm) { kick(); return; } running = true; id = raf(loop); },
      stop() { running = false; caf(id); },
      lost() { running = false; caf(id); },
      restore() { build(); dirty = true; },
    };
  }

  if (!worker) return make;
  let api = null, size = null, parked = false;
  G.onmessage = (e) => {
    const m = e.data;
    if (m.t === "init") {
      try { api = make(m.canvas, () => G.postMessage({ t: "live" })); } catch (err) { G.postMessage({ t: "fail", why: String(err && err.message || err) }); return; }
      if (!api) { G.postMessage({ t: "fail", why: "no webgl2 in worker" }); return; }
      m.canvas.addEventListener("webglcontextlost", (ev) => { ev.preventDefault(); api.lost(); });
      m.canvas.addEventListener("webglcontextrestored", () => { api.restore(); api.resize(...size); if (!parked) api.start(); });
      api.look({ pal: m.pal, bg: m.bg, sig: m.sig, rm: m.rm, lowp: m.lowp });
      size = [m.w, m.h, m.dpr]; api.scroll(m.y); api.resize(...size);
      G.postMessage({ t: "ok" });
      api.start();
      return;
    }
    if (!api) return;
    if (m.t === "size") { size = [m.w, m.h, m.dpr]; api.resize(...size); }
    else if (m.t === "scroll") api.scroll(m.y);
    else if (m.t === "ptr") api.pointer(m.x, m.y);
    else if (m.t === "clk") api.click(m.x, m.y);
    else if (m.t === "look") api.look(m);
    else if (m.t === "still") api.still(m.still);
    else if (m.t === "park") { parked = m.on; if (m.on) api.stop(); else api.start(); }
  };
}
