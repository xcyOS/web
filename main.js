// xcyOS — os.xcy.cx. No dependencies. Every visual is a live simulation drawn here.
(() => {
  "use strict";
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const RM = matchMedia("(prefers-reduced-motion: reduce)").matches;
  // phones, small laptops and data-saver: half the canvas pixels and 30 fps for the always-on visuals
  const LOWP = matchMedia("(pointer: coarse)").matches || (navigator.hardwareConcurrency || 8) <= 4 || (navigator.deviceMemory || 8) <= 4 || !!navigator.connection?.saveData;
  const FRAME = LOWP ? 1000 / 30 - 2 : 0;
  // start heavy visuals after the first paint, one per frame
  const later = (fn) => requestAnimationFrame(() => setTimeout(fn, 0));
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  const css = (v) => getComputedStyle(document.documentElement).getPropertyValue(v).trim();
  const esc = (s) => s.replace(/[&<>]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;" }[c]));
  // terminal sims: runs of spaces become fixed-width gaps, so screen readers don't read space-aligned
  // columns as text (WCAG F33/F34) while the monospace layout stays exactly the same
  const gap = (h) => h.replace(/ {2,}/g, (m) => `<i class=gp style="--n:${m.length}"></i>`);
  let mintRGB = css("--mint-rgb");

  // run fn when el is visible; pause when not
  function whenVisible(el, on, off) {
    const io = new IntersectionObserver((es) => es.forEach((e) => (e.isIntersecting ? on() : off && off())), { threshold: 0.15 });
    io.observe(el);
  }
  // for one-shot terminal sims: returns hold(), which resolves at once while el is on screen and
  // otherwise waits until it scrolls back, so a sim never rewrites DOM nobody can see
  function gate(el) {
    let vis = false, wake = [];
    whenVisible(el, () => { vis = true; wake.forEach((f) => f()); wake = []; }, () => (vis = false));
    return () => (vis ? Promise.resolve() : new Promise((f) => wake.push(f)));
  }
  // one rAF-coalesced resize pass for everything
  const resizers = []; let rzq = 0;
  const onResize = (fn) => resizers.push(fn);
  addEventListener("resize", () => { if (!rzq) rzq = requestAnimationFrame(() => { rzq = 0; resizers.forEach((f) => f()); }); }, { passive: true });
  // layout epoch: bumped whenever boxes may have moved (scroll, resize, a panel opening). Pointer handlers
  // keep an element's rect for as long as the epoch stands, instead of forcing style and layout on every move
  let epoch = 0;
  const moved = () => { epoch++; };
  addEventListener("scroll", moved, { passive: true }); addEventListener("resize", moved, { passive: true });
  document.addEventListener("toggle", moved, true);
  // FLIP: a layout change lands in one step, then plays back as transform animations on the compositor.
  // el grows from its old box to the new one, and whatever sits after it on screen slides into place,
  // so resizing a panel costs two layouts in total instead of one for every frame of the animation.
  function flip(el, mutate, ms = 500) {
    if (RM || !el.animate) { mutate(); moved(); return; }
    const after = [];
    for (let n = el; n && n !== document.body; n = n.parentElement) for (let s = n.nextElementSibling; s; s = s.nextElementSibling) after.push(s);
    const a = el.getBoundingClientRect(), tops = after.map((f) => f.getBoundingClientRect().top);
    mutate(); moved();
    const b = el.getBoundingClientRect(), o = { duration: ms, easing: "cubic-bezier(.2,.8,.2,1)" };
    if (!b.width || !b.height) return;
    el.animate({ translate: [`${(a.left + a.width / 2 - b.left - b.width / 2).toFixed(2)}px ${(a.top + a.height / 2 - b.top - b.height / 2).toFixed(2)}px`, "0px 0px"], scale: [`${(a.width / b.width).toFixed(4)} ${(a.height / b.height).toFixed(4)}`, "1 1"] }, o);
    after.forEach((f, i) => {
      const r = f.getBoundingClientRect(), dy = tops[i] - r.top;
      if (!dy || Math.min(r.top, tops[i]) > innerHeight || r.bottom + Math.abs(dy) < 0) return;    // only what is on screen at either end
      f.animate({ translate: [`0px ${dy.toFixed(2)}px`, "0px 0px"] }, o);
    });
  }

  /* ---------------- themes ---------------- */
  // signal (the CRT glow, scanlines, tear) is always on; a theme only swaps the signal colour,
  // which the page, the hero cube and the background all read
  const root = document.documentElement;
  const lookHooks = [];
  const THEMES = [
    ["phosphor", "#7fd18b", "p1 green · default"],
    ["signal", "#9fb5a5", "mint"],
    ["amber", "#c2a582", "warm tube"],
    ["ice", "#93bde0", "cold steel"],
    ["cobalt", "#86a8f2", "deep blue"],
    ["cyan", "#7fd6d0", "coolant"],
    ["violet", "#b1a3e6", "ultraviolet"],
    ["rose", "#e0a3b4", "soft alarm"],
    ["ember", "#e69a62", "hot copper"],
    ["mono", "#cfcfcf", "paper white"],
  ];
  const sync = () => { mintRGB = css("--mint-rgb"); lookHooks.forEach((f) => f()); };
  (function themePicker() {
    const btn = $("#thm-b"), list = $("#thm-l"), name = $("#thm-n");
    const cur = () => root.dataset.theme || "phosphor";
    list.innerHTML = THEMES.map(([n, c, d]) => `<li role=option id="th-${n}" data-t="${n}" aria-selected="false"><i class=sw style="--c:${c}" aria-hidden=true></i>${n}<em>${d}</em></li>`).join("");
    const items = $$("li", list);
    let act = 0;
    const mark = () => {
      items.forEach((li) => li.setAttribute("aria-selected", li.dataset.t === cur()));
      name.textContent = cur();                                  // the button is named by its own text: "theme <name>"
    };
    const focusItem = (i) => {
      act = (i + items.length) % items.length;
      items.forEach((li, k) => li.classList.toggle("act", k === act));
      list.setAttribute("aria-activedescendant", items[act].id);
      items[act].scrollIntoView({ block: "nearest" });
    };
    const open = () => { list.hidden = false; btn.setAttribute("aria-expanded", "true"); focusItem(Math.max(0, THEMES.findIndex((t) => t[0] === cur()))); list.focus(); };
    const close = (refocus, quiet) => { list.hidden = true; btn.setAttribute("aria-expanded", "false"); if (refocus) btn.focus({ focusVisible: !quiet }); };
    const pick = (t) => {
      if (t === "phosphor") root.removeAttribute("data-theme"); else root.dataset.theme = t;
      try { localStorage.setItem("xcyos.theme", t); } catch (e) {}
      mark(); sync();
    };
    btn.addEventListener("click", () => (list.hidden ? open() : close(true, true)));
    btn.addEventListener("keydown", (e) => { if (e.key === "ArrowDown" || e.key === "ArrowUp") { e.preventDefault(); open(); } });
    list.addEventListener("keydown", (e) => {
      if (e.key === "ArrowDown") { e.preventDefault(); focusItem(act + 1); }
      else if (e.key === "ArrowUp") { e.preventDefault(); focusItem(act - 1); }
      else if (e.key === "Home") { e.preventDefault(); focusItem(0); }
      else if (e.key === "End") { e.preventDefault(); focusItem(items.length - 1); }
      else if (e.key === "Enter" || e.key === " ") { e.preventDefault(); pick(items[act].dataset.t); close(true); }
      else if (e.key === "Escape") { e.preventDefault(); close(true); }
      else if (e.key === "Tab") close(false);
    });
    items.forEach((li, k) => {
      li.addEventListener("pointerenter", () => focusItem(k));
      li.addEventListener("click", () => { pick(li.dataset.t); close(true, true); });   // pointer pick: no focus ring
    });
    document.addEventListener("pointerdown", (e) => { if (!list.hidden && !e.target.closest(".thm")) close(false); });
    mark();
  })();
  sync();

  /* ---------------- background: the circuit lattice ----------------
     The xcy.cx lattice engine, rebuilt as a living, multi-layer circuit board. One WebGL2 context
     on an OffscreenCanvas in a worker (main thread when that is missing), two passes:
       cell pass   → two cols×rows RGBA8 targets (MRT). Each fragment IS one 6×10 css-px cell and
                     resolves a stack of layers for it: HUD panels and the probe readout, IC packages
                     (DIP, QFP, BGA) with LEDs, plated holes and fiducials, the routed signal net with
                     passives, data and power buses, an inner copper layer, silkscreen, copper pour,
                     and the xcy.cx domain-warped heat field. The second target carries each cell's
                     emitted light and is mipmapped: a free, correctly coloured bloom.
       raster pass → every device pixel, at display rate while the camera drifts: fetch its cell,
                     test one bit of a generated 6×10 bitmap glyph, add two bloom scales.
     Everything is a pure function of (cell, time), so the board can re-route itself, fire signal
     bursts out of busy chips, heat up around them and fault, with no CPU state at all. */
  function circuitEngine(G, worker) {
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
          if (style === 1) hz ? put(gi, blk, x, y + 1) : put(gi, blk, x + 1, y);   // heavy: two bits wide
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
      "XCY-SOC", "VOID-CORE", "RUNIT", "XBPS", "LIMINE", "BTRFS", "SNAPPER", "NIRI", "WAYLAND", "PIPEWIRE", "GLIBC", "ZRAM", "SEATD", "GREETD", "ELOGIND", "DBUS",
      "[ OK ] RUNIT STAGE 2", "XBPS-INSTALL -SU", "SNAPPER: PRE #412", "LIMINE: ENTRY 3 BOOT", "NIRI: DP-1 3840X2160@144", "BTRFS: SUBVOL @ RW", "ZRAM0: 8G ZSTD SWAP", "MOUNT /DEV/NVME0N1P2 /",
      "WLAN0: LINK UP 2.4G", "PIPEWIRE: 48KHZ Q256", "SV UP GREETD", "XCY UPDATE: PRE #411", "LINUX 7.3.7_1 READY", "GREETD: SESSION NIRI", "DBUS: SYSTEM BUS OK", "ELOGIND: SEAT0 READY",
      "WAYLAND-1 CONNECTED", "SNAPPER: POST #412", "XBPS: 3 PKGS UPDATED", "FSCK NVME0N1P1 CLEAN", "VOID GLIBC X86_64", "HYPRLAND: OCO PATCH OK", "POLKITD: AGENT UP", "SCHED: BORE 1000HZ",
      "XCYOS-ZRAM: PRIO 100", "XCY DOCTOR: ALL GREEN", "LIMINE: SNAPSHOT 410", "UDEVD: COLDPLUG DONE", "AGETTY TTY2 READY", "ACPID: POWER BUTTON", "NM: CONNECTED XCYNET", "XCY SESSION SET NIRI",
      "XCY-MB REV0.1", "GND", "+3V3", "+5V", "VCORE", "BOOT", "JTAG", "UART0", "NVME0", "PCIE X4", "USB-C", "SPI0", "I2C1", "CLK 24M", "RST", "PWR",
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

    const CELL = `#version 300 es
    precision highp float; precision highp int;
    uniform vec2 uG; uniform ivec2 uC0; uniform float uT, uIntro, uAsp, uSig;
    uniform vec2 uPtr, uPtrS, uOrg; uniform vec3 uClk[4]; uniform vec3 uPal[6];
    uniform vec4 uZ[4], uZb[4];                         // breaches: x, y, radius, t0 · life, seed, repair angle
    uniform highp sampler2D uStr;
    layout(location = 0) out vec4 o;
    layout(location = 1) out vec4 og;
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
    float fbm(vec2 p){ float a = 0.5, s = 0.0; for (int i = 0; i < 4; i++){ s += a * vn(p); p = mat2(1.6, 1.2, -1.2, 1.6) * p; a *= 0.5; } return s; }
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
      for (int j = -1; j <= 1; j++) for (int i = -1; i <= 1; i++){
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

    void main(){
      ivec2 sc = ivec2(gl_FragCoord.xy);
      ivec2 c = sc + uC0;
      float t = uT;
      float tear = 0.0;
      if (uSig > 0.5){                                      // tear: a thin band slips sideways for a moment
        int te = int(floor(t * 2.5));
        if (hf(ivec2(te, 7), 71u) < 0.16 && fract(t * 2.5) < 0.22){
          int g0 = int(hf(ivec2(te, 8), 72u) * uG.y), gh = 1 + int(hf(ivec2(te, 9), 73u) * 3.0);
          if (sc.y >= g0 && sc.y < g0 + gh){ c.x += (hf(ivec2(te, 10), 74u) < 0.5 ? -1 : 1) * (2 + int(hf(ivec2(te, 11), 75u) * 9.0)); tear = 1.0; }
        }
      }
      ivec2 tl = fdiv(c, TL);
      // heat: the xcy.cx domain-warped field, pushed up around busy packages
      vec2 p = vec2(c.x, float(c.y) * uAsp) / 38.0;
      vec2 wq = vec2(fbm(p * 0.6 + vec2(t * 0.016, 1.7)), fbm(p * 0.6 + vec2(4.3, -t * 0.012)));
      float n = fbm(p + 1.6 * wq + vec2(t * 0.009, -t * 0.007));
      float hot = 0.0;
      for (int j = -1; j <= 1; j++) for (int i = -1; i <= 1; i++){
        ivec4 R; uint ch;
        if (chip(tl + ivec2(i, j), R, ch)){
          vec2 dd = (vec2(c) - vec2(R.x + R.z, R.y + R.w) * 0.5) * vec2(1.0, uAsp);
          hot += actS(ch, t) * exp(-dot(dd, dd) / 900.0);
        }
      }
      float n2 = n + 0.32 * hot, heat = smoothstep(0.28, 0.72, n2);
      float lv = n2 * 8.0, fr = fract(lv), ce = min(fr, 1.0 - fr);
      vec2 gr = vec2(dFdx(lv), dFdy(lv)); float gl = max(length(gr), 1e-4);

      bool done = false, wire = false, live = false, prb = false;
      int hxg = 0; float hxk = 0.0, hxa = 0.0;
      float pv = 0.0, wv = 0.0, hd = 0.0, flt = 0.0;

      // probe readout, screen-anchored beside the pointer
      if (uPtrS.x > -1000.0){
        ivec2 pb = ivec2(floor(uPtrS)) + ivec2(3, 2), l = sc - pb;
        if (l.x >= 0 && l.x <= 21 && l.y >= 0 && l.y <= 4){
          done = true; live = true; prb = true;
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
      if (!done && panel(c)){ done = true; live = true; }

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
        if (eL && pathR(c, PL, P0, hp(bL, 41u), mm, s, kk)) edge(mm, s, LL, hp(bL, 41u), bL, 21u, 0.42, PL, P0, m, pv, wv, hd, flt);
        if (eR && pathR(c, P0, PR, hp(b, 41u), mm, s, kk)) edge(mm, s, LR, hp(b, 41u), b, 21u, 0.42, P0, PR, m, pv, wv, hd, flt);
        if (eU && pathD(c, PU, P0, hp(bU, 42u), mm, s)) edge(mm, s, LU, hp(bU, 42u), bU, 22u, 0.3, PU, P0, m, pv, wv, hd, flt);
        if (eD && pathD(c, P0, PD, hp(b, 42u), mm, s)) edge(mm, s, LD, hp(b, 42u), b, 22u, 0.3, P0, PD, m, pv, wv, hd, flt);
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
      // ---- breaches: a fault blooms, corrupts the board red, then a repair front patches it ----
      for (int i = 0; i < 4; i++){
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
            gi = ch; done = true; live = true;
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
            done = true; live = true; continue;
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
            done = true; live = true;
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
      vec2 dv = (vec2(c) - uPtr) * vec2(1.0, uAsp);
      float pd = length(dv);
      if (pd < 22.0){
        float f = 1.0 - pd / 22.0;
        if (wire || live){ k += 0.3 * f; acc = max(acc, 0.55 * f); if (pal == 0) pal = 1; }
        else k += 0.06 * f;
        if (wire && abs(pd - mod(t * 18.0, 22.0)) < 0.8){ k = max(k, 0.8); acc = 1.0; pal = 1; }
      }
      for (int i = 0; i < 4; i++){
        float age = t - uClk[i].z;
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
      if (uIntro < 6.0){                                    // boot: the board decodes outward from the hero
        float rd = length((vec2(sc) - uOrg) * vec2(1.0, uAsp)), Rr = uIntro * 95.0;
        if (rd > Rr + 1.5){ gi = 0; blk = 0; k = 0.0; acc = 0.0; }
        else if (rd > Rr - 4.0){
          float f = 1.0 - (Rr + 1.5 - rd) / 5.5;
          if (hf(c, uint(t * 30.0)) < 0.55 * f + 0.15){ blk = 1; gi = scram(c); }
          k = max(k, 0.25 + 0.5 * f); acc = max(acc, f); pal = 1;
        }
      }
      k = clamp(k, 0.0, 1.0); acc = clamp(acc, 0.0, 1.0);
      vec3 pc = uPal[pal], hi = clamp(mix(vec3(dot(pc, vec3(0.3, 0.59, 0.11))), pc, 2.2) * 1.15, 0.0, 1.0);
      o = vec4(float(gi) / 255.0, k, acc, float(blk | (pal << 3)) / 255.0);
      og = vec4(mix(vec3(0.0), hi, acc) * k * ((gi > 0 || blk >= 2) ? 1.0 : 0.0), 1.0);
    }`;

    const RAST = `#version 300 es
    precision highp float; precision highp int;
    uniform highp sampler2D uCells, uGlow, uFont;
    uniform ivec2 uCell; uniform vec2 uInvCell, uTex, uVp, uSub; uniform float uInvBit, uDim, uSig; uniform vec3 uPal[6];
    out vec4 o;
    void main(){
      vec2 pf = vec2(gl_FragCoord.x, uVp.y - gl_FragCoord.y) + uSub;
      ivec2 px = ivec2(floor(pf));
      // px + 0.5 sits half a pixel from any cell edge, so a float multiply floors to the same cell as an int divide
      vec2 pc = vec2(px) + 0.5;
      ivec2 cell = ivec2(pc * uInvCell), l = px - cell * uCell, bt = ivec2((vec2(l) + 0.5) * uInvBit);
      vec4 d = texelFetch(uCells, cell, 0);
      int gi = int(d.r * 255.0 + 0.5), a = int(d.a * 255.0 + 0.5), blk = a & 7, pal = a >> 3;
      float on = 0.0;
      if ((gi > 0 || blk >= 2) && bt.x < 6 && bt.y < 10) on = texelFetch(uFont, ivec2(gi * 6 + bt.x, blk * 10 + bt.y), 0).r;
      vec3 p = uPal[pal], hi = clamp(mix(vec3(dot(p, vec3(0.3, 0.59, 0.11))), p, 2.2) * 1.15, 0.0, 1.0);
      vec3 ink = mix(uPal[0], hi, clamp(d.b * 1.15, 0.0, 1.0));
      ink = mix(ink, vec3(1.0), smoothstep(0.86, 1.0, d.g) * 0.8);
      vec3 col = ink * d.g * on;
      // bloom: two mips of the emitted-light target, a tight halo and a wide haze
      vec2 uv = pc * uInvCell / uTex;
      col += textureLod(uGlow, uv, 1.2).rgb * 0.38 + textureLod(uGlow, uv, 3.0).rgb * (0.45 + 0.25 * uSig);
      vec2 v = gl_FragCoord.xy / uVp - 0.5;
      col *= (1.0 - 0.55 * dot(v, v)) * uDim;
      o = vec4(col, 1.0);
    }`;

    function make(canvas) {
      const gl = canvas.getContext("webgl2", { alpha: false, antialias: false, depth: false, stencil: false, preserveDrawingBuffer: false, powerPreference: "high-performance" });
      if (!gl) return null;
      const st = { w: 1, h: 1, cols: 1, rows: 1, bit: 1, cw: 6, ch: 10, dpr: 1, scroll: 0, c0: [0, 0], sub: [0, 0] };
      const look = { acc: [0.62, 0.71, 0.65], sig: 1, rm: false, lowp: false };
      const ptrCss = [-1e4, -1e4], ptr = [-1e4, -1e4], ptrS = [-1e4, -1e4], clk = new Float32Array(12).fill(-99);
      let cellP, rasP, tex, glow, font, str, fbo, vao, lin, ci = 0;
      const T0 = performance.now();
      const prog = (fs) => {
        const mk = (ty, s) => { const o = gl.createShader(ty); gl.shaderSource(o, s); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS) && !gl.isContextLost()) throw new Error(gl.getShaderInfoLog(o)); return o; };
        const p = gl.createProgram(); gl.attachShader(p, mk(gl.VERTEX_SHADER, VS)); gl.attachShader(p, mk(gl.FRAGMENT_SHADER, fs)); gl.linkProgram(p);
        if (!gl.getProgramParameter(p, gl.LINK_STATUS) && !gl.isContextLost()) throw new Error(gl.getProgramInfoLog(p));
        const c = new Map(); return { p, u: (n) => (c.has(n) ? c.get(n) : (c.set(n, gl.getUniformLocation(p, n)), c.get(n))) };
      };
      const r8 = (w, h, data) => {
        const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.R8, w, h, 0, gl.RED, gl.UNSIGNED_BYTE, data); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 4);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
        return t;
      };
      const build = () => {
        cellP = prog(CELL); rasP = prog(RAST);
        vao = gl.createVertexArray(); tex = gl.createTexture(); glow = gl.createTexture(); fbo = gl.createFramebuffer();
        font = r8(AW, AH, atlas()); str = r8(32, STR.length, strTex());
        lin = gl.createSampler();
        gl.samplerParameteri(lin, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.samplerParameteri(lin, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
        gl.samplerParameteri(lin, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.samplerParameteri(lin, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
        alloc();
      };
      const alloc = () => {
        for (const t of [tex, glow]) {
          gl.bindTexture(gl.TEXTURE_2D, t);
          gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, st.cols, st.rows, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
          gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
          gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
        }
        gl.generateMipmap(gl.TEXTURE_2D);
        gl.bindFramebuffer(gl.FRAMEBUFFER, fbo);
        gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0);
        gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT1, gl.TEXTURE_2D, glow, 0);
        gl.drawBuffers([gl.COLOR_ATTACHMENT0, gl.COLOR_ATTACHMENT1]);
        gl.bindFramebuffer(gl.FRAMEBUFFER, null);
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
      const cells = (t, intro) => {
        breaches(t);
        gl.bindFramebuffer(gl.FRAMEBUFFER, fbo); gl.viewport(0, 0, st.cols, st.rows);
        gl.useProgram(cellP.p); const u = cellP.u;
        gl.activeTexture(gl.TEXTURE3); gl.bindTexture(gl.TEXTURE_2D, str); gl.uniform1i(u("uStr"), 3); gl.activeTexture(gl.TEXTURE0);
        gl.uniform2f(u("uG"), st.cols, st.rows); gl.uniform2i(u("uC0"), st.c0[0], st.c0[1]);
        gl.uniform1f(u("uT"), t); gl.uniform1f(u("uIntro"), intro); gl.uniform1f(u("uAsp"), 10 / 6); gl.uniform1f(u("uSig"), look.sig);
        gl.uniform2f(u("uPtr"), ptr[0], ptr[1]); gl.uniform2f(u("uPtrS"), ptrS[0], ptrS[1]); gl.uniform3fv(u("uClk"), clk); gl.uniform4fv(u("uZ"), zA); gl.uniform4fv(u("uZb"), zB);
        gl.uniform2f(u("uOrg"), (st.cols - 1) * 0.5, (st.rows - 1) * 0.3); gl.uniform3fv(u("uPal"), pal());
        gl.drawArrays(gl.TRIANGLES, 0, 3);
        gl.bindFramebuffer(gl.FRAMEBUFFER, null);
        gl.bindTexture(gl.TEXTURE_2D, glow); gl.generateMipmap(gl.TEXTURE_2D);
        lastC0 = st.c0.join();
      };
      const pal = () => [0.6, 0.63, 0.66, ...look.acc, 0.45, 0.72, 0.98, 0.9, 0.62, 0.36, 0.98, 0.36, 0.44, 0.68, 0.56, 0.98];
      const raster = () => {
        gl.viewport(0, 0, st.w, st.h);
        gl.useProgram(rasP.p); const u = rasP.u;
        gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, tex); gl.uniform1i(u("uCells"), 0);
        gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, glow); gl.bindSampler(1, lin); gl.uniform1i(u("uGlow"), 1);
        gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D, font); gl.uniform1i(u("uFont"), 2);
        gl.activeTexture(gl.TEXTURE0);
        gl.uniform2i(u("uCell"), st.cw, st.ch); gl.uniform2f(u("uInvCell"), 1 / st.cw, 1 / st.ch); gl.uniform1f(u("uInvBit"), 1 / st.bit);
        gl.uniform2f(u("uTex"), st.cols, st.rows); gl.uniform2f(u("uVp"), st.w, st.h); gl.uniform2f(u("uSub"), st.sub[0], st.sub[1]);
        gl.uniform3fv(u("uPal"), pal()); gl.uniform1f(u("uSig"), look.sig); gl.uniform1f(u("uDim"), 0.9);
        gl.drawArrays(gl.TRIANGLES, 0, 3);
        gl.bindSampler(1, null);
      };
      // cells tick at 24 Hz (20 on low-power devices): they are discrete, more would repeat. The
      // raster runs at display rate (capped at 60) so the drifting camera glides by whole pixels.
      let tick = -1, dirty = true, id = 0, running = false, lastR = 0;
      const raf = G.requestAnimationFrame ? G.requestAnimationFrame.bind(G) : (f) => setTimeout(() => f(performance.now()), 16);
      const caf = G.cancelAnimationFrame ? G.cancelAnimationFrame.bind(G) : clearTimeout;
      // the raster only changes when the cells tick or the camera crosses a whole device pixel, so an
      // idle frame between ticks costs nothing. Slow devices step down to the low-power cadence.
      let lastKey = "", slow = 0, lastNow = 0;
      const frame = (now) => {
        if (gl.isContextLost()) return;
        const el = (now - T0) / 1000, t = look.rm ? 40 : el, intro = look.rm ? 99 : el;
        if (running && lastNow && el > 4) {
          const dt = now - lastNow;
          if (dt < 250) slow = slow * 0.97 + (dt > 26 ? 1 : 0) * 0.03;          // share of frames missing ~40 fps
          if (!look.lowp && slow > 0.5) look.lowp = true;
        }
        lastNow = now;
        const hz = look.lowp ? 20 : 24, tk = Math.floor(t * hz);
        if (!dirty && now - lastR < (look.lowp ? 1000 / 30 - 2 : 1000 / 60 - 2)) return;
        place(el);
        const key = tk + "," + st.c0.join() + "," + Math.round(st.sub[0]) + "," + Math.round(st.sub[1]);
        if (!dirty && key === lastKey) return;
        lastR = now; lastKey = key;
        gl.bindVertexArray(vao);
        if (tk !== tick || st.c0.join() !== lastC0 || dirty) { tick = tk; cells(tk / hz, intro); }
        raster(); dirty = false;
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
        try { api = make(m.canvas); } catch (err) { G.postMessage({ t: "fail", why: String(err && err.message || err) }); return; }
        if (!api) { G.postMessage({ t: "fail", why: "no webgl2 in worker" }); return; }
        m.canvas.addEventListener("webglcontextlost", (ev) => { ev.preventDefault(); api.lost(); });
        m.canvas.addEventListener("webglcontextrestored", () => { api.restore(); api.resize(...size); if (!parked) api.start(); });
        api.look({ acc: m.acc, sig: m.sig, rm: m.rm, lowp: m.lowp });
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
      else if (m.t === "park") { parked = m.on; m.on ? api.stop() : api.start(); }
    };
  }

  const lookNow = () => ({ acc: mintRGB.split(",").map((v) => +v / 255), sig: 1 });
  later(function field() {
    let cv = $("#bg");
    const dims = () => ({ w: cv.clientWidth || innerWidth, h: cv.clientHeight || innerHeight, dpr: LOWP ? 1 : Math.min(2, devicePixelRatio || 1) });
    let send = null;
    const fresh = () => { const r = cv.cloneNode(); cv.replaceWith(r); cv = r; return r; };
    function mainThread() {
      let api = null;
      try { api = circuitEngine(self, false)(cv); } catch (e) { console.warn("field:", e); }
      if (!api) { legacyField(fresh()); return; }
      cv.addEventListener("webglcontextlost", (e) => { e.preventDefault(); api.lost(); });
      cv.addEventListener("webglcontextrestored", () => { api.restore(); const d = dims(); api.resize(d.w, d.h, d.dpr); api.start(); });
      api.look({ ...lookNow(), rm: RM, lowp: LOWP });
      const d = dims(); api.resize(d.w, d.h, d.dpr); api.scroll(scrollY); api.start();
      send = (m) => {
        if (m.t === "size") api.resize(m.w, m.h, m.dpr); else if (m.t === "scroll") api.scroll(m.y); else if (m.t === "ptr") api.pointer(m.x, m.y);
        else if (m.t === "clk") api.click(m.x, m.y); else if (m.t === "look") api.look(m); else if (m.t === "park") m.on ? api.stop() : api.start();
      };
    }
    // the board renders off the main thread when the browser can hand a canvas to a worker
    if (cv.transferControlToOffscreen && typeof Worker !== "undefined") {
      try {
        const url = URL.createObjectURL(new Blob([`(${circuitEngine.toString()})(self, true)`], { type: "text/javascript" }));
        const wk = new Worker(url), off = cv.transferControlToOffscreen();
        let ok = false;
        const bail = () => { if (ok === null) return; ok = null; wk.terminate(); fresh(); mainThread(); };
        wk.onmessage = (e) => { if (e.data.t === "ok") { ok = true; URL.revokeObjectURL(url); } else if (e.data.t === "fail") { console.warn("field worker:", e.data.why); bail(); } };
        wk.onerror = (e) => { e.preventDefault(); if (!ok) bail(); };
        wk.postMessage({ t: "init", canvas: off, ...dims(), y: scrollY, ...lookNow(), rm: RM, lowp: LOWP }, [off]);
        send = (m) => { if (ok !== null) wk.postMessage(m); };
      } catch (e) { console.warn("field: no worker", e); fresh(); mainThread(); }
    } else mainThread();
    const post = (m) => send && send(m);
    onResize(() => post({ t: "size", ...dims() }));
    let sq = 0;                                                     // one scroll message per frame, not per event
    addEventListener("scroll", () => { if (!sq) sq = requestAnimationFrame(() => { sq = 0; post({ t: "scroll", y: scrollY }); }); }, { passive: true });
    if (!RM) {
      let px = -1e4, py = -1e4, pq = 0;
      addEventListener("pointermove", (e) => { px = e.clientX; py = e.clientY; if (!pq) pq = requestAnimationFrame(() => { pq = 0; post({ t: "ptr", x: px, y: py }); }); }, { passive: true });
      document.addEventListener("pointerleave", () => post({ t: "ptr", x: -1e4, y: -1e4 }));
      addEventListener("pointerdown", (e) => post({ t: "clk", x: e.clientX, y: e.clientY }), { passive: true });
    }
    document.addEventListener("visibilitychange", () => post({ t: "park", on: document.hidden }));
    lookHooks.push(() => post({ t: "look", ...lookNow() }));
  });

  /* fallback without WebGL2: the drifting glyph field on canvas 2D, 30 fps */
  function legacyField(c) {
    // auth.xcy.cx set, plus box-drawing, blocks, katakana, math and hex
    const GL = " ..··'::;~=<>x*▒▓█/\\|-+◆" + "░▒▓▖▗▘▝▚▞┼╳╱╲┤├┬┴─│◇◈○●□■▫▪◦∙∴∵≡≈∆∇λΣπΩ¤§¦" + "ｱｲｳｴｵｶｷｸｹｺｻｼｽｾｿﾀﾁﾂﾃﾄﾅﾆﾇﾈﾉ" + "0123456789ABCDEF#%&@$?!";
    const G = [...GL], NG = G.length;
    const DENS = 1 / 300, CAP = 720;
    const FONT = '12px ui-monospace, "Cascadia Code", Consolas, monospace';
    // palette: grey, grey flash, then auth mint and the rare accents
    const PAL = [[120, 120, 120], [200, 200, 200], [143, 209, 143], [194, 165, 130], [120, 180, 210], [176, 104, 96], [168, 140, 210]];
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
      function tick(ms) {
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
      onResize(resize); resize();
      if (!RM) requestAnimationFrame(tick);
    }
  }

  /* ---------------- hero: the xcy glass cube, in ASCII ----------------
     The logo is a glass cube seen corner-on: a hexagon, a Y of front edges, the three back
     edges showing through, oil-slick swirls on the faces and x / c / y floating on them.
     Each frame one ray per character cell is cast against the cube (≈4k cells, a fraction of a
     millisecond), the result is packed into a cols×rows texture and the GPU draws every glyph in
     one instanced call. Like the background board, the whole engine runs in a worker on an
     OffscreenCanvas, so the page's main thread does nothing per frame; the page only measures,
     rasterises the font-dependent bits (letter masks, glyph atlas) and forwards the pointer.
     The HUD readout is the grid's first row, so even that never touches the DOM.
     Without worker canvases it runs here; without WebGL2 the same grid is drawn as 2D blits. */
  const HERO_GLY = " .·:-=+*%#@▒▓█◆_‾/\\│0123456789ABCDEFxGHILSTUWXY°";   // glyph atlas order: index 0 is empty
  function heroEngine(G, worker) {
    // make(canvas, o) → engine. o: { gly, gl (try WebGL2, else 2D), rm, frame (min ms between frames),
    // mint "r,g,b", lost(), scratch(w, h) → 2D canvas (2D fallback only) }
    function make(c, o) {
      const GLY = [...o.gly];
      const GI = Object.fromEntries(GLY.map((g, i) => [g, i]));
      const SCR = [..."▒▓·:-=+*%#@◆"].map((g) => GI[g]);
      // palette: 0 grey, 1 white, 2 signal (mint/amber), 3 amber, 4 ice blue, 5 rose, 6 violet
      let mintRGB = o.mint;
      const PAL = () => { const m = mintRGB.split(",").map(Number); return [[215, 215, 215], [245, 245, 245], m, [214, 160, 104], [120, 170, 235], [214, 120, 140], [160, 130, 220]]; };
      let W = 0, H = 0, d = 1, fs, cw, chh, cols = 0, rows = 0, ox, oy, S, grid = null, seeds, revealAt, letters = null, atl = null;
      const t0 = performance.now();
      // expanded mode (widescreen): taller canvas, bigger cube, an outer lattice, an orbit ring and a hex field
      let big = false, CC = 0, CR = 0, revealBase = 0, hex = [], lastT = 0;

      // ---------------- layout: the page measures, the engine lays the grid out ----------------
      function layout(m) {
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
      // which lands the x / y faces back where the logo has them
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
      function lattice(t, yaw, pitch) {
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
        if (big) lattice(t, yaw, pitch);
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
        // 3 · x / c / y float on the faces that face us, each on a cleared patch of glass
        const L = letters, faces = [[0, 1, 0, "c"], [0, -1, 0, "c"], [1, 0, 0, "y"], [-1, 0, 0, "y"], [0, 0, 1, "x"], [0, 0, -1, "x"]];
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
        if (t - hudT > 0.14 || t < hudT) { hudT = t; hudS = `XCY.CUBE  YAW=${(((yaw * 180) / Math.PI) % 360).toFixed(1).padStart(5)}°  GLASS${big ? `  LATTICE  HEX ${hex.length}` : ""}`; }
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
          if (tone !== mintRGB) { tone = mintRGB; gl.uniform3fv(U.uPal, PAL().flat()); }
          gl.activeTexture(gl.TEXTURE0);
          gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, cols, rows, gl.RGBA_INTEGER, gl.UNSIGNED_BYTE, grid);
          gl.clear(gl.COLOR_BUFFER_BIT);
          gl.drawArraysInstanced(gl.TRIANGLES, 0, 6, cols * rows);
        }
        // a lost context takes the program and both textures with it: the page starts a fresh engine
        c.addEventListener("webglcontextlost", (e) => { e.preventDefault(); run = false; });
        c.addEventListener("webglcontextrestored", () => o.lost());
        return { kind: "gl", setup, draw };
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
          if (tone !== mintRGB || upA !== atl) {             // one tinted glyph sheet per palette colour
            tone = mintRGB; upA = atl;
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
        return { kind: "2d", setup, draw };
      }

      // ---------------- loop ----------------
      let run = false, lid = 0, lastF = 0;
      const gpu = o.gl ? makeGPU() : make2D();
      if (!gpu) return null;
      const raf = G.requestAnimationFrame ? G.requestAnimationFrame.bind(G) : (f) => setTimeout(() => f(performance.now()), 16);
      const still = () => { if (!grid || !letters || !atl) return; raster(o.rm ? 3 : (performance.now() - t0) / 1000); gpu.draw(); };
      function loop(ts) {
        lid = 0;
        if (!run) return;                                           // off screen or hidden tab: the loop stops instead of spinning
        lid = raf(loop);
        if (ts - lastF < o.frame || !letters || !atl) return;
        lastF = ts;
        raster((ts - t0) / 1000); gpu.draw();
      }
      return {
        kind: gpu.kind,
        size(m) { if (m.reveal && !o.rm) revealBase = (performance.now() - t0) / 1000; layout(m); gpu.setup(); still(); },   // reveal: the grid decodes in again
        ptr(x, y) { tmx = x; tmy = y; },
        look(mint) { mintRGB = mint; if (!run) still(); },
        run(on) { run = on && !o.rm; if (run && !lid) lid = raf(loop); },
      };
    }

    if (!worker) return make;
    let api = null;
    G.onmessage = (e) => {
      const m = e.data;
      if (m.t === "init") {
        try { api = make(m.canvas, { gly: m.gly, gl: true, rm: m.rm, frame: m.frame, mint: m.mint, lost: () => G.postMessage({ t: "lost" }) }); }
        catch (err) { G.postMessage({ t: "fail", why: String((err && err.message) || err) }); return; }
        G.postMessage(api ? { t: "ok" } : { t: "fail", why: "no webgl2 in worker" });
        return;
      }
      if (!api) return;
      if (m.t === "size") api.size(m); else if (m.t === "ptr") api.ptr(m.x, m.y); else if (m.t === "look") api.look(m.mint); else if (m.t === "run") api.run(m.on);
    };
  }

  later(() => later(function hero() {
    let c = $("#logo");
    const hudAB = $("#logo-ab"), fr = c.closest(".hero-frame"), hb = $("#hero-x"), WIDE = matchMedia("(min-width: 1280px) and (pointer: fine)");
    const GLY = [...HERO_GLY], MONO = css("--mono") || "monospace", SANS = css("--sans") || "sans-serif";
    const scratch = (w, h) => { const k = document.createElement("canvas"); k.width = w; k.height = h; return k; };

    // ---------------- font work stays on the page: x c y as cell masks, and the glyph atlas ----------------
    function buildLetters(cw, chh) {
      // cell-shaped supersampling so the letters keep their proportions in non-square cells
      const lr = Math.max(6, Math.round(74 / chh)), lc = Math.max(6, Math.round((lr * chh * 0.62) / cw)), PW = 6, PH = 10;
      const k = scratch(lc * PW, lr * PH), x = k.getContext("2d", { willReadFrequently: true });
      x.font = `500 100px ${SANS}`;
      const xh = x.measureText("x").actualBoundingBoxAscent || 52;
      const size = (100 * k.height * 0.56) / xh, base = k.height * 0.74;        // x-height fills 56% of the box
      const out = {};
      for (const ch of "xcy") {
        x.clearRect(0, 0, k.width, k.height); x.fillStyle = "#fff";
        x.font = `500 ${size}px ${SANS}`; x.textAlign = "center"; x.textBaseline = "alphabetic";
        x.fillText(ch, k.width / 2, base);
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
    function atlas(fs, cw, chh, scale) {
      const gw = Math.ceil(cw * scale), gh = Math.ceil(chh * scale);
      const k = scratch(gw * GLY.length, gh), x = k.getContext("2d", { willReadFrequently: true });
      x.fillStyle = "#fff"; x.textBaseline = "middle"; x.textAlign = "center";
      x.font = `${fs * scale}px ${MONO}`;
      GLY.forEach((g, i) => { if (i) x.fillText(g, i * gw + gw / 2, gh / 2 + scale * 0.3); });
      return { w: k.width, h: k.height, data: new Uint8Array(x.getImageData(0, 0, k.width, k.height).data.buffer) };
    }

    // ---------------- engine: worker first, then this thread, then 2D ----------------
    let send = () => {}, kind = "gl", sentA = "", sentL = "", sentS = "", gen = 0, vis = false;
    const active = () => vis && !document.hidden;
    const up = () => { hudAB.style.visibility = "hidden"; };          // the engine draws the readout from here on
    function measure(reveal) {
      const d = Math.min(devicePixelRatio || 1, 2), w = c.clientWidth, h = c.clientHeight;
      if (!w || !h) return;
      const fs = w < 600 ? 7 : 9, cw = fs * 0.62, chh = fs * 1.05, big = fr.classList.contains("big") && WIDE.matches;
      const sc = kind === "2d" ? d : 2 * d, ak = fs + ":" + sc + ":" + gen, lk = fs + ":" + gen, sk = [w, h, d, fs, big, ak].join();
      if (sk === sentS && !reveal) return;                          // nothing changed since the last message
      const m = { t: "size", w, h, d, fs, big, reveal: !!reveal };
      if (ak !== sentA) m.atlas = atlas(fs, cw, chh, sc);
      if (lk !== sentL) m.letters = buildLetters(cw, chh);
      sentS = sk; sentA = ak; sentL = lk;
      send(m);
    }
    const kick = () => { sentS = sentA = sentL = ""; measure(false); send({ t: "run", on: active() }); };
    let roq = 0;
    const ro = new ResizeObserver(() => { if (!roq) roq = requestAnimationFrame(() => { roq = 0; measure(false); }); });
    const vio = new IntersectionObserver((es) => { vis = es[es.length - 1].isIntersecting; send({ t: "run", on: active() }); }, { threshold: 0.15 });
    const fresh = () => { const r = c.cloneNode(); c.replaceWith(r); c = r; ro.disconnect(); ro.observe(c); vio.disconnect(); vio.observe(c); };
    const opts = () => ({ gly: HERO_GLY, rm: RM, frame: FRAME, mint: mintRGB });
    function mainThread() {
      const o = { ...opts(), scratch, lost: () => { fresh(); mainThread(); kick(); } };
      let api = null;
      try { api = heroEngine(self, false)(c, { ...o, gl: true }); } catch (e) { console.warn("hero:", e); }
      if (!api) { fresh(); try { api = heroEngine(self, false)(c, { ...o, gl: false }); } catch (e) { console.warn("hero 2d:", e); } }
      if (!api) { send = () => {}; return; }
      kind = api.kind; up();
      send = (m) => { if (m.t === "size") api.size(m); else if (m.t === "ptr") api.ptr(m.x, m.y); else if (m.t === "look") api.look(m.mint); else if (m.t === "run") api.run(m.on); };
    }
    function boot() {
      kind = "gl";
      if (c.transferControlToOffscreen && typeof Worker !== "undefined") {
        try {
          const url = URL.createObjectURL(new Blob([`(${heroEngine.toString()})(self, true)`], { type: "text/javascript" }));
          const wk = new Worker(url), off = c.transferControlToOffscreen();
          let ok = false;
          const bail = () => { if (ok === null) return; ok = null; wk.terminate(); fresh(); mainThread(); kick(); };
          wk.onmessage = (e) => {
            const m = e.data;
            if (m.t === "ok") { ok = true; URL.revokeObjectURL(url); up(); }
            else if (m.t === "fail") { console.warn("hero worker:", m.why); bail(); }
            else if (m.t === "lost" && ok !== null) { ok = null; wk.terminate(); fresh(); boot(); kick(); }
          };
          wk.onerror = (e) => { e.preventDefault(); if (!ok) bail(); };
          wk.postMessage({ t: "init", canvas: off, ...opts() }, [off]);
          send = (m) => { if (ok !== null) wk.postMessage(m, m.atlas ? [m.atlas.data.buffer] : []); };
          return;
        } catch (e) { console.warn("hero: no worker", e); fresh(); }
      }
      mainThread();
    }
    boot();
    ro.observe(c); vio.observe(c);
    kick();
    document.fonts?.ready.then(() => { gen++; measure(false); });   // the real faces replace the fallback ones in the masks and the atlas
    document.addEventListener("visibilitychange", () => send({ t: "run", on: active() }));
    lookHooks.push(() => send({ t: "look", mint: mintRGB }));
    if (!RM) {
      let px = 0, py = 0, pq = 0, r = null, re = -1;
      fr.addEventListener("pointermove", (e) => { px = e.clientX; py = e.clientY; if (!pq) pq = requestAnimationFrame(() => { pq = 0; if (re !== epoch) { re = epoch; r = c.getBoundingClientRect(); } send({ t: "ptr", x: (px - r.left) / r.width - 0.5, y: (py - r.top) / r.height - 0.5 }); }); }, { passive: true });
      fr.addEventListener("pointerleave", () => { cancelAnimationFrame(pq); pq = 0; send({ t: "ptr", x: 0, y: 0 }); }, { passive: true });
    }
    if (hb) {
      const expand = (on) => {
        flip(fr, () => { fr.classList.toggle("big", on); });
        hb.setAttribute("aria-pressed", on); hb.setAttribute("aria-label", on ? "collapse hero" : "expand hero");
        measure(true);                                              // one resize, and the grid decodes in again at the new size
      };
      hb.addEventListener("click", () => expand(!fr.classList.contains("big")));
      fr.addEventListener("keydown", (e) => { if (e.key === "Escape" && fr.classList.contains("big")) { expand(false); hb.focus(); } });
      WIDE.addEventListener("change", () => { if (!WIDE.matches && fr.classList.contains("big")) expand(false); });
    }
  }));

  /* ---------------- ticker ---------------- */
  (function ticker() {
    const items = [["xcy", "22 crates · 1233 tests"], ["selftest", "391 checks"], ["rust", "1.99 · std-only"], ["desktops", "labwc · niri · hyprland · mango"], ["niri", "26.04"], ["hyprland", "0.57.2 · oco"], ["mango", "0.19.10"], ["shell", "quickshell · xcy shell"], ["boot", "limine · bios + uefi"], ["snapper", "before/after every xcy update"], ["guard", "failed boots start the last good snapshot"], ["deps", "0 third-party crates"], ["overlay", "42 templates"], ["kernel", "7.3.7 · zen 4/5 · cachyos + omarchy"], ["sched", "bore · 1000 hz"], ["i/o", "adios on nvme"], ["zram", "zstd · 50%"], ["net", "bbr + cake"], ["repo", "offline · signed"], ["lab", "virtualbox · 67 checks"], ["disk", "luks2 · btrfs · ext4 · xfs"], ["login", "tty1 · greetd · ly"]];
    const h = items.map(([k, v]) => `<span><b>${k}</b>${v}</span>`).join("");
    $("#ticker").innerHTML = h + h;
  })();

  /* ---------------- source: explorer over the public xcyOS repositories ----------------
     repo.json is the index; file previews live in chunks next to it, fetched when a file is opened.
     repo.json is written by snapshot.mjs from xcycx/xcyOS-infra and xcycx/xcyOS-pkgs (tree, sizes, line counts, the first 60
     lines of each text file with local machine paths redacted). Loaded only when the panel nears
     the viewport; nothing here runs per frame. */
  (function source() {
    const root = $("#src"); if (!root) return;
    const treeEl = $("#src-tree"), code = $("#src-code"), crumb = $("#src-crumb"), meta = $("#src-meta"), q = $("#src-q");
    const LANG = {
      rs: ["rust", "rs"], toml: ["toml", "cf"], md: ["markdown", "md"], conf: ["config", "cf"], cfg: ["config", "cf"], ini: ["config", "cf"], example: ["config", "cf"],
      json: ["json", "cf"], kdl: ["kdl", "kd"], lua: ["lua", "lu"], sh: ["shell", "sh"], patch: ["patch", "pa"], tpl: ["template", "sh"], desktop: ["desktop entry", "cf"],
      txt: ["text", "tx"], csv: ["csv", "tx"], rules: ["udev rules", "sh"], env: ["shell", "sh"], svg: ["svg", "tx"],
    };
    const langOf = (p) => {
      const b = p.split("/").pop();
      if (b === "template" || b === "Makefile" || b === "run" || b === "finish" || /^(INSTALL|REMOVE)$/.test(b)) return ["shell", "sh"];
      const m = b.match(/\.([a-z0-9]+)$/i);
      return (m && LANG[m[1].toLowerCase()]) || ["text", "tx"];
    };
    const kb = (n) => (n < 1024 ? n + " B" : (n / 1024).toFixed(n < 10240 ? 1 : 0) + " KB");
    let R = null, files = [], open = new Set([""]), sel = "README.md", tab = "tree", lang = "", cursor = 0;

    // ---- syntax colouring: one regex per language, tokens escaped one by one ----
    const KW = {
      rs: "fn|let|mut|pub|use|mod|struct|enum|impl|match|if|else|for|while|loop|return|const|static|trait|where|as|in|ref|self|Self|crate|super|type|unsafe|move|dyn|break|continue|Some|None|Ok|Err|true|false",
      sh: "if|then|else|elif|fi|for|do|done|case|esac|while|function|export|local|return|in|vopt_if|vopt_bool",
      lu: "local|function|end|if|then|else|elseif|return|for|do|in|nil|true|false|and|or|not",
      kd: "true|false|null",
    };
    const RX = {};
    const rx = (k) => RX[k] || (RX[k] = (() => {
      const com = { rs: "//.*", kd: "//.*", lu: "--.*", sh: "#.*", cf: "[#;].*", tx: "(?!)", md: "(?!)", pa: "(?!)" }[k];
      const kw = KW[k] ? `\\b(?:${KW[k]})\\b` : "(?!)";
      return new RegExp(`(${com})|("(?:[^"\\\\]|\\\\.)*"|'(?:[^'\\\\]|\\\\.)*')|(${kw})|(\\b\\d[\\d_.]*\\b)|(\\$\\{[^}]*\\}|\\$\\w+|#\\[[^\\]]*\\]|\\b[A-Z][A-Z0-9_]{2,}\\b)`, "g");
    })());
    function hl(line, k) {
      if (k === "pa") { const c = line[0] === "+" ? "ad" : line[0] === "-" ? "rm" : line.startsWith("@@") ? "kw" : ""; return c ? `<span class=t-${c}>${esc(line)}</span>` : esc(line); }
      if (k === "md") {
        if (/^#{1,6}\s/.test(line)) return `<span class=t-kw>${esc(line)}</span>`;
        return esc(line).replace(/`([^`]+)`/g, "<span class=t-st>`$1`</span>").replace(/\*\*([^*]+)\*\*/g, "<b>$1</b>");
      }
      if (k === "cf" && /^\s*\[[^\]]+\]\s*$/.test(line)) return `<span class=t-kw>${esc(line)}</span>`;
      if (k === "tx") return esc(line);
      const re = rx(k); re.lastIndex = 0; let out = "", i = 0, m;
      while ((m = re.exec(line))) {
        if (!m[0]) { re.lastIndex++; continue; }
        out += esc(line.slice(i, m.index));
        const c = m[1] ? "cm" : m[2] ? "st" : m[3] ? "kw" : m[4] ? "nu" : "vr";
        out += `<span class=t-${c}>${esc(m[0])}</span>`; i = m.index + m[0].length;
      }
      return out + esc(line.slice(i));
    }

    // ---- tree ----
    function build() {
      const dirs = new Map([["", { path: "", name: "", kids: [], files: 0, lines: 0 }]]);
      const dir = (p) => {
        if (dirs.has(p)) return dirs.get(p);
        const i = p.lastIndexOf("/"), parent = dir(i < 0 ? "" : p.slice(0, i));
        const d = { path: p, name: p.slice(i + 1), kids: [], files: 0, lines: 0, dir: true };
        dirs.set(p, d); parent.kids.push(d); return d;
      };
      for (const f of files) {
        const i = f.path.lastIndexOf("/"), d = dir(i < 0 ? "" : f.path.slice(0, i));
        d.kids.push(f);
        for (let p = d; ; ) { p.files++; p.lines += f.lines; if (!p.path) break; const j = p.path.lastIndexOf("/"); p = dirs.get(j < 0 ? "" : p.path.slice(0, j)); }
      }
      for (const d of dirs.values()) d.kids.sort((a, b) => (a.dir === b.dir ? a.name.localeCompare(b.name) : a.dir ? -1 : 1));
      return dirs.get("");
    }
    let TREE = null;
    function rows() {                                                // visible rows, in order
      const out = [];
      const qs = q.value.replace(/\s+/g, "").toLowerCase();
      if (qs || lang) {
        for (const f of files) {
          if (lang && f.lang[0] !== lang) continue;
          if (qs) { const s = fuzzy(f.path.toLowerCase(), qs); if (s === null) continue; f.score = s; } else f.score = 0;
          out.push({ f, depth: 0, flat: true });
        }
        out.sort((a, b) => a.f.score - b.f.score || a.f.path.localeCompare(b.f.path));
        return out.slice(0, 120);
      }
      (function walk(d, depth) { for (const k of d.kids) { out.push(k.dir ? { d: k, depth } : { f: k, depth }); if (k.dir && open.has(k.path)) walk(k, depth + 1); } })(TREE, 0);
      return out;
    }
    function fuzzy(s, qs) {                                          // subsequence match; lower is better, null = none
      let i = 0, gaps = 0, last = -1;
      for (const ch of qs) { const j = s.indexOf(ch, i); if (j < 0) return null; if (last >= 0) gaps += j - last - 1; last = j; i = j + 1; }
      return gaps + (s.includes(qs) ? -50 : 0) + s.length * 0.01;
    }
    const mark = (p, qs) => {                                        // highlight the matched letters
      if (!qs) return esc(p);
      let i = 0, out = "";
      for (const ch of p) { if (i < qs.length && ch.toLowerCase() === qs[i]) { out += `<em>${esc(ch)}</em>`; i++; } else out += esc(ch); }
      return out;
    };
    let R0 = [];
    function render() {
      if (tab === "log") {
        treeEl.setAttribute("role", "list");
        treeEl.innerHTML = R.log.map(([h, d, s], i) => `<div class="src-c${i ? "" : " head"}" role="listitem"><span class=h>${h}</span><span class=d>${d}</span><span class=s>${esc(s)}</span></div>`).join("");
        return;
      }
      treeEl.setAttribute("role", "tree");
      const qs = q.value.replace(/\s+/g, "").toLowerCase();
      R0 = rows();
      cursor = Math.min(cursor, Math.max(0, R0.length - 1));
      treeEl.innerHTML = R0.length ? R0.map((r, i) => {
        if (r.d) return `<div class="src-r dir${open.has(r.d.path) ? " op" : ""}${i === cursor ? " cur" : ""}" role="treeitem" aria-expanded="${open.has(r.d.path)}" data-i=${i} style="--d:${r.depth}"><i class=tw></i><span class=n>${esc(r.d.name)}/</span><span class=z>${r.d.files}</span></div>`;
        const f = r.f;
        return `<div class="src-r f${f.path === sel ? " on" : ""}${i === cursor ? " cur" : ""}" role="treeitem" aria-selected="${f.path === sel}" data-i=${i} style="--d:${r.depth}"><i class="dot l-${f.lang[1]}"></i><span class=n>${r.flat ? mark(f.path, qs) : esc(f.name)}</span><span class=z>${f.link ? "link" : kb(f.size)}</span></div>`;
      }).join("") : `<div class=src-wait>no file matches</div>`;
    }
    // one fetch per preview chunk, shared by every file in it; a failed fetch may be tried again
    const REPO_URL = "repo.json", got = new Map();
    let byPath = new Map();
    const chunk = (n) => {
      if (!got.has(n)) got.set(n, fetch(new URL(R.chunks[n], new URL(REPO_URL, location.href))).then((r) => { if (!r.ok) throw 0; return r.json(); }).then((m) => { for (const p in m) { const f = byPath.get(p); if (f) f.preview = m[p]; } }).catch((e) => { got.delete(n); throw e; }));
      return got.get(n);
    };
    function show(path) {
      const f = byPath.get(path); if (!f) return;
      sel = path;
      crumb.innerHTML = path.split("/").map((s, i, a) => (i === a.length - 1 ? `<b>${esc(s)}</b>` : `<span>${esc(s)}</span>`)).join(`<i>/</i>`);
      if (f.link) { meta.innerHTML = `<span>symlink</span>`; code.innerHTML = `<span class=t-cm># subpackage link</span>\n${esc(f.preview)}`; return; }
      if (f.chunk != null && f.preview === undefined) {
        meta.innerHTML = `<span class="dot l-${f.lang[1]}"></span><span>${f.lang[0]}</span><span>${f.lines.toLocaleString("en")} lines</span><span>${kb(f.size)}</span>`;
        code.textContent = "loading preview…";
        chunk(f.chunk).then(() => { if (sel === path) show(path); }, () => { if (sel === path) code.textContent = "preview unavailable"; });
        return;
      }
      const pv = f.preview == null ? null : f.preview.split("\n");
      meta.innerHTML = `<span class="dot l-${f.lang[1]}"></span><span>${f.lang[0]}</span><span>${f.lines.toLocaleString("en")} lines</span><span>${kb(f.size)}</span>${pv && f.lines > pv.length ? `<span class=pv>preview · first ${pv.length}</span>` : ""}`;
      if (!pv) { code.textContent = "binary file"; return; }
      const w = String(pv.length).length;
      code.innerHTML = pv.map((l, i) => `<span class=ln>${String(i + 1).padStart(w)}</span>${hl(l, f.lang[1]) || " "}`).join("\n") + (f.lines > pv.length ? `\n<span class=ln>${"".padStart(w)}</span><span class=t-cm>… ${(f.lines - pv.length).toLocaleString("en")} more lines in the repository</span>` : "");
      code.scrollTop = 0;
    }
    function act(i, how) {
      const r = R0[i]; if (!r) return;
      cursor = i;
      if (r.d) { if (how === "close" || (how !== "open" && open.has(r.d.path))) open.delete(r.d.path); else open.add(r.d.path); render(); }
      else { show(r.f.path); render(); }
    }
    function langs() {
      const by = new Map();
      for (const f of files) { const k = f.lang[0]; const v = by.get(k) || { k, c: f.lang[1], lines: 0, n: 0 }; v.lines += f.lines; v.n++; by.set(k, v); }
      const L = [...by.values()].sort((a, b) => b.lines - a.lines), tot = L.reduce((a, b) => a + b.lines, 0);
      $("#src-langs").innerHTML = `<div class=bar>${L.map((v) => `<i class="l-${v.c}" style="flex:${v.lines}" title="${v.k}"></i>`).join("")}</div><div class=keys>${L.slice(0, 7).map((v) => `<button data-lang="${v.k}" class="${lang === v.k ? "on" : ""}"><i class="dot l-${v.c}"></i>${v.k} <span>${((v.lines / tot) * 100).toFixed(1)}%</span></button>`).join("")}</div>`;
      $("#src-tot").innerHTML = `<b>${files.length}</b> files · <b>${tot.toLocaleString("en")}</b> lines · ${R.repos.length > 1 ? `<b>${R.repos.length}</b> repositories · ` : ""}${R.date}`;
    }
    function boot(data) {
      R = data;
      files = R.files.map(([path, size, lines, preview, kind]) => ({ path, name: path.split("/").pop(), size, lines, preview: kind === 2 ? undefined : preview, chunk: kind === 2 ? preview : null, link: kind === 1, lang: kind === 1 ? ["link", "tx"] : langOf(path) }));
      byPath = new Map(files.map((f) => [f.path, f]));
      TREE = build();
      $("#src-repo").textContent = R.repos.map((r, i) => (i ? r.name.split("/")[1] : r.name)).join(" · ");
      $("#src-repo").title = R.repos.map((r) => `${r.name} @ ${r.sha.slice(0, 7)}`).join("\n");
      for (const r of R.repos) if (r.root) open.add(r.root);
      sel = R.readme;
      langs(); render(); show(sel);
    }
    // ---- events ----
    treeEl.addEventListener("click", (e) => { const r = e.target.closest(".src-r"); if (r) act(+r.dataset.i); });
    treeEl.addEventListener("keydown", (e) => {
      if (tab !== "tree" || !R0.length) return;
      const k = e.key, r = R0[cursor];
      if (k === "ArrowDown" || k === "j") cursor = Math.min(R0.length - 1, cursor + 1);
      else if (k === "ArrowUp" || k === "k") cursor = Math.max(0, cursor - 1);
      else if (k === "ArrowRight" && r.d) return e.preventDefault(), act(cursor, "open");
      else if (k === "ArrowLeft" && r.d) return e.preventDefault(), act(cursor, "close");
      else if (k === "Enter" || k === " ") return e.preventDefault(), act(cursor);
      else return;
      e.preventDefault(); render(); $(".src-r.cur", treeEl)?.scrollIntoView({ block: "nearest" });
      if (R0[cursor].f) show(R0[cursor].f.path), render();
    });
    let qt = 0;
    q.addEventListener("input", () => { clearTimeout(qt); qt = setTimeout(() => { cursor = 0; if (tab !== "tree") setTab("tree"); render(); }, 60); });
    q.addEventListener("keydown", (e) => { if (e.key === "ArrowDown" || e.key === "Enter") { e.preventDefault(); treeEl.focus(); if (e.key === "Enter" && R0[0]) act(0); } else if (e.key === "Escape") { q.value = ""; render(); } });
    $("#src-langs").addEventListener("click", (e) => { const b = e.target.closest("[data-lang]"); if (!b) return; lang = lang === b.dataset.lang ? "" : b.dataset.lang; cursor = 0; if (tab !== "tree") setTab("tree"); langs(); render(); });
    const xb = $("#src-x"), wide = matchMedia("(min-width: 1280px)");
    const expand = (on) => {
      flip(root, () => { root.classList.toggle("big", on); });
      xb.setAttribute("aria-pressed", on); xb.setAttribute("aria-label", on ? "collapse explorer" : "expand explorer");
      $("span", xb).textContent = on ? "collapse" : "expand";
      if (on) setTimeout(() => { const r = root.getBoundingClientRect(); if (r.bottom > innerHeight || r.top < 0) root.scrollIntoView({ behavior: RM ? "auto" : "smooth", block: "center" }); }, 480);
    };
    xb.addEventListener("click", () => expand(!root.classList.contains("big")));
    root.addEventListener("keydown", (e) => { if (e.key === "Escape" && root.classList.contains("big")) { expand(false); xb.focus(); } });
    wide.addEventListener("change", () => { if (!wide.matches && root.classList.contains("big")) expand(false); });
    function setTab(t) { tab = t; $(".src-b", root).classList.toggle("log", t === "log"); $$(".src-tabs button", root).forEach((b) => { b.classList.toggle("on", b.dataset.tab === t); b.setAttribute("aria-selected", b.dataset.tab === t); }); render(); }
    $$(".src-tabs button", root).forEach((b) => (b.onclick = () => R && setTab(b.dataset.tab)));
    addEventListener("keydown", (e) => {                             // "/" focuses the filter while the panel is on screen
      if (e.key !== "/" || e.target.closest("input, textarea")) return;
      const r = root.getBoundingClientRect(); if (r.bottom < 0 || r.top > innerHeight) return;
      e.preventDefault(); q.focus();
    });
    // ---- lazy load ----
    const io = new IntersectionObserver((es) => {
      if (!es.some((e) => e.isIntersecting)) return; io.disconnect();
      fetch(REPO_URL).then((r) => r.json()).then(boot).catch(() => { treeEl.innerHTML = `<div class=src-wait>mirror unavailable</div>`; });
    }, { rootMargin: "900px 0px" });
    io.observe(root);
  })();

  /* ---------------- 01 boot sim ---------------- */
  (function boot() {
    const el = $("#bootterm"), hold = gate(el);
    let token = 0, started = false;
    const menu = (sel) => [
      `<span class=hd>  xcyOS · Limine</span>`, "",
      ...["linux 7.3.7_1", "linux 7.3.7_1 (fallback)", "linux lts (rescue)", "Snapshots ▸"].map((s, i) => (i === sel ? `<span class=sel>  ▸ ${s.padEnd(42)}</span>` : `    ${s}`)),
      "", `<span class=dm>  ↑↓ select · enter boot · e edit · auto in 3s</span>`];
    const lines = [
      ["[    0.000000] Linux version 7.3.7_1 (xcyos-kernel) #1 SMP PREEMPT", 18],
      ["[    0.000000] Command line: root=UUID=7f3e… rw rootflags=subvol=@ amd_pstate=active nowatchdog … quiet splash", 18],
      ["[    0.031337] sched: BORE (Burst-Oriented Response Enhancer) enabled", 18],
      ["[    0.402118] btrfs: device fsid 7f3e… devid 1 transid 4412 /dev/nvme0n1p2", 18],
      ["[    0.611904] amd-pstate: driver amd-pstate-epp, status active", 60],
      ["<span class=dm>dracut: xcyos-bootcount · this boot is counted until the desktop confirms it</span>", 80],
      ["", 10],
      ["<span class=hd>runit: stage 1</span>", 80],
      ["  mounting pseudo-filesystems ............................. <span class=ok>ok</span>", 40],
      ["  udevd: coldplug ......................................... <span class=ok>ok</span>", 40],
      ["  xcy gpu policy: nouveau or nvidia, before drivers load ... <span class=ok>ok</span>", 40],
      ["  btrfs subvolumes @ @home @snapshots @log @cache ......... <span class=ok>ok</span>", 40],
      ["  firewall: nftables rules loaded ......................... <span class=ok>ok</span>", 40],
      ["  hwclock, sysctl, swap ..................................... <span class=ok>ok</span>", 40],
      ["<span class=hd>runit: stage 2</span>", 80],
      ["  [<span class=ok>run</span>] dbus  polkitd  NetworkManager  chronyd  turnstiled", 50],
      ["  [<span class=ok>run</span>] socklog-unix  nanoklogd  nftables  bluetoothd", 50],
      ["  [<span class=ok>run</span>] xcyos-zram  xcyos-firstboot  xcyos-power  xcyos-boot-guard", 50],
      ["  [<span class=wn>vm </span>] qemu-ga enabled (hypervisor=kvm) · spice-vdagent enabled", 50],
      ["", 10],
      ["<span class=dm>zram0: 50% of RAM · zstd · swap priority 100</span>", 120],
      ["", 10],
      ["  <span class=hd>xcyOS</span> · tty1 · login starts the niri session", 30],
      ["  login: <span class=c>█</span>", 0],
    ];
    async function play() {
      const my = ++token;
      for (let s = 0; s < 3; s++) { el.innerHTML = gap(menu(s === 2 ? 0 : s % 2).join("\n")); await sleep(500); if (my !== token) return; }
      el.innerHTML = gap(menu(0).join("\n")); await sleep(500);
      let out = "";
      for (const [l, ms] of lines) {
        if (my !== token) return;
        out += l + "\n"; el.innerHTML = gap(out); await sleep(RM ? 0 : ms + Math.random() * 60); await hold();
      }
    }
    $("#boot-replay").onclick = play;
    whenVisible(el, () => { if (!started) { started = true; play(); } });
  })();

  /* ---------------- 02 window manager sim ---------------- */
  (function wm() {
    const strip = $("#wm-strip"), mini = $("#wm-mini"), tag = $("#wm-tag");
    const apps = [
      { t: "foot · ~", body: "$ xcy session status\nsession   niri\nshell     xcyos (quickshell)\nlocker    hyprlock\nlogin     tty1\n\n$ xcy doctor\n✓ kernel identity   7.3.7\n✓ boot to session   ok\n✓ i/o scheduler     adios\n✓ zram              zstd\n$ █" },
      { t: "launcher · xcy shell", body: "> fire\n  firefox\n  firewall settings\n  files: firmware.md\n\n  ─────────────\n  apps · files · calc\n  settings · windows" },
      { t: "nvim · plan.md", body: "## Done in the lab\n- the iso builds\n- installs: 4 desktops\n- boot guard, rollback\n- power-cut tests\n\n## Next\n- real hardware\n- palette, logo\n- release repo" },
      { t: "btop", body: "cpu ▁▂▃▅▃▂▁▂▄▆▅▃\nmem ████████░░ 7.9G\nnet ▂▁▁▃▁▂▁▁▅▁\n\nniri        1.1%\nquickshell  0.4%\npipewire    0.4%\nfoot        0.2%" },
      { t: "firefox · os.xcy.cx", body: "┌────────────────┐\n│ xcyOS          │\n│                │\n│ atomic void.   │\n│ zero overhead. │\n└────────────────┘" },
      { t: "mpv · neo", body: "▶ 01:12:44 / 02:01:09\nvulkan · hdr10 · pq\n\n████████████░░░░░░" },
    ];
    const wins = apps.map((a, i) => {
      const d = document.createElement("div"); d.className = "wm-win";
      d.innerHTML = `<div class=wt><span>${esc(a.t)}</span><span>${i + 1}</span></div><pre>${gap(esc(a.body))}</pre>`;
      strip.appendChild(d); return d;
    });
    mini.innerHTML = apps.map(() => "<i></i>").join("");
    const dots = $$("i", mini);
    let mode = "niri", focus = 0, timer = 0, running = false, wsNow = "", zed = false;
    const ws = $("#wm-ws"), title = $("#wm-title");
    // windows move by transform only (compositor); a size is set once per slot, never animated
    const place = (w, l, t, wd, ht) => { w.style.transform = `translate3d(${l.toFixed(1)}px,${t.toFixed(1)}px,0)`; if (wd) { w.style.width = wd.toFixed(1) + "px"; w.style.height = ht.toFixed(1) + "px"; } };
    const put = (el, prop, v) => { if (el[prop] !== v) el[prop] = v; };           // unchanged text is not rewritten
    let W = 0, H = 0;
    const measure = () => { W = strip.clientWidth; H = strip.clientHeight; };
    function layout() {
      const gap = 10;
      if (!W) measure();
      if (mode === "niri") {
        // scrolling columns: each column ~ 46% wide, view scrolls to keep focus visible
        const cw = W * 0.46, start = 16 - Math.max(0, focus * (cw + gap) - (W - cw) / 2);
        wins.forEach((w, i) => place(w, start + i * (cw + gap), 0, cw, H));
      } else if (mode === "labwc") {
        // stacking: the four windows of the workspace cascade, the focused one on top
        const vis = [0, 1, 2, 3].map((k) => (Math.floor(focus / 4) * 4 + k) % wins.length);
        wins.forEach((w, i) => {
          const k = vis.indexOf(i);
          if (k < 0) { w.style.zIndex = ""; return place(w, W + 40, 0); }
          w.style.zIndex = i === focus ? 5 : k + 1;
          place(w, 14 + k * 0.145 * (W - 28), k * 0.085 * H, 0.54 * (W - 28), 0.72 * H);
        });
      } else {
        // hyprland: dwindle. mango: a master and a stack. The first 4 windows of the visible workspace
        const vis = [0, 1, 2, 3].map((k) => (Math.floor(focus / 4) * 4 + k) % wins.length);
        const r = mode === "mango" ? [[0, 0, .55, 1], [.55, 0, .45, 1 / 3], [.55, 1 / 3, .45, 1 / 3], [.55, 2 / 3, .45, 1 / 3]] : [[0, 0, .55, 1], [.55, 0, .45, .5], [.55, .5, .225, .5], [.775, .5, .225, .5]];
        wins.forEach((w, i) => {
          const k = vis.indexOf(i);
          if (k < 0) return place(w, W + 40, 0);                     // slides out at the size it has
          const [a, b, c, dd] = r[k];
          place(w, 14 + a * (W - 28) + (a ? gap / 2 : 0), b * H + (b ? gap / 2 : 0), c * (W - 28) - gap / 2, dd * H - (dd < 1 ? gap / 2 : 0));
        });
      }
      if (mode !== "labwc" && zed) wins.forEach((w) => (w.style.zIndex = ""));
      if (zed !== (mode === "labwc")) strip.classList.toggle("stk", (zed = mode === "labwc"));   // stacked windows are opaque
      wins.forEach((w, i) => w.classList.toggle("f", i === focus));
      dots.forEach((m, i) => m.classList.toggle("f", i === focus));
      const wsH = mode === "niri" ? "<b>1</b> 2 3" : [1, 2].map((n) => (n === Math.floor(focus / 4) + 1 ? `<b>${n}</b>` : n)).join(" ");
      if (wsH !== wsNow) ws.innerHTML = wsNow = wsH;
      put(title, "textContent", apps[focus].t);
      put(tag, "textContent", { niri: "LIVE · NIRI · SCROLLING COLUMNS", hypr: "LIVE · HYPRLAND · DWINDLE", mango: "LIVE · MANGO · MASTER + STACK", labwc: "LIVE · LABWC · STACKING" }[mode]);
    }
    function step() { focus = (focus + 1) % wins.length; layout(); }
    function start() { if (running) return; running = true; layout(); if (!RM) timer = setInterval(step, 1800); }
    function stop() { running = false; clearInterval(timer); }
    $$("[data-wm]").forEach((b) => (b.onclick = () => { mode = b.dataset.wm; $$("[data-wm]").forEach((o) => o.classList.toggle("on", o === b)); layout(); }));
    $("#wm").addEventListener("click", (e) => { if (e.target.closest(".wm-win")) { focus = wins.indexOf(e.target.closest(".wm-win")); layout(); } });
    onResize(() => { measure(); layout(); });
    const clock = $("#wm-clock"), clk = () => put(clock, "textContent", new Date().toTimeString().slice(0, 5));
    clk(); setInterval(() => { if (running) clk(); }, 10000);
    whenVisible($("#wm"), () => { clk(); start(); }, stop);
  })();

  /* ---------------- 03 rollback ---------------- */
  (function rollback() {
    const line = $("#rb-line"), term = $("#rb-term"), state = $("#rb-state");
    const snaps = [
      { id: 41, tag: "v0.1.0", when: "11-28", what: "install" },
      { id: 52, tag: "pre", when: "12-01", what: "mesa 25.3" },
      { id: 53, tag: "post", when: "12-01", what: "mesa 25.3" },
      { id: 60, tag: "pre", when: "12-04", what: "kernel 7.3.7" },
      { id: 61, tag: "post", when: "12-04", what: "kernel 7.3.7", bad: true },
    ];
    let cur = snaps.length - 1, busy = false;
    function render() {
      line.innerHTML = `<div class=axis></div>` + snaps.map((s, i) => `<button class="snap${i === cur ? " cur" : ""}${s.bad ? " bad" : ""}${i > cur ? " ghost" : ""}" data-i=${i} style="left:${6 + i * (88 / (snaps.length - 1))}%"><em>${s.when}</em><i></i><span>#${s.id} ${s.tag}</span></button>`).join("");
      $$(".snap", line).forEach((b) => (b.onclick = () => go(+b.dataset.i)));
    }
    function log(html) { term.innerHTML = gap(html); }
    const idle = () => log(`<span class=dm># snapper list (root)</span>\n` + snaps.map((s) => ` ${String(s.id).padStart(3)} │ ${s.tag.padEnd(6)} │ 2026-${s.when} │ ${s.what}${s.bad ? "  <span class=er>← boot failed</span>" : ""}`).join("\n") + `\n\n<span class=dm>$</span> <span class=c>█</span>`);
    async function go(i) {
      if (busy || i === cur) return; busy = true;
      const s = snaps[i];
      const steps = [
        `<span class=dm>$</span> sudo xcy rollback ${s.id}`,
        `  snapshot     #${s.id} (${s.tag}, ${s.what})`,
        `  keep         @ → @.before-rollback-2026-12-10`,
        `  new root     @snapshots/${s.id}/snapshot → @`,
        `  /boot        kernels and the menu rebuilt for #${s.id}`,
        `  boot guard   counts the next boot`,
        `<span class=ok>  ✓ snapshot #${s.id} is the system. reboot to enter it.</span>`,
      ];
      let out = "";
      for (const l of steps) { out += l + "\n"; log(out + `<span class=c>█</span>`); await sleep(RM ? 0 : 260); }
      cur = i; render(); state.innerHTML = `tracking <b>#${s.id} ${s.tag}</b>`; busy = false;
    }
    render(); idle();
  })();

  /* ---------------- 04 stack ---------------- */
  (function stack() {
    const S = [
      ["XCY", "toolchain", "0.9.0", "live", "selftest 391", "xcy://xcy", "The operating plane: build, sync, ISO, install, update, rollback, settings and the VM lab. One std-only Rust workspace of 22 crates, zero crates from outside.", ["RUST", "STD-ONLY", "OFFLINE"]],
      ["XCYOS-KERNEL", "kernel", "7.3.7", "live", "boots in every lab run", "xcy://kernel", "Custom Void kernel optimized for Zen 4 and Zen 5, with CachyOS and Omarchy patches cherry-picked. Renamed and shadowed so Void's linux never overwrites it; Void's LTS kernel can sit beside it as a rescue entry.", ["CACHYOS", "OMARCHY", "ZEN 4/5", "BORE"]],
      ["LABWC", "desktop", "0.20.3", "live", "the live desktop", "xcy://session/labwc", "The desktop the ISO boots into, and the fallback every install gets: on a machine without working 3D it draws with software rendering.", ["WLROOTS", "STACKING", "SOFTWARE FALLBACK"]],
      ["NIRI", "desktop", "26.04", "live", "the lab's base install", "xcy://session/niri", "Scrollable tiling: columns on an endless strip, with xwayland-satellite for X11 apps. The lab installs it on btrfs with Limine and UEFI, then clones that machine for every test.", ["RUST", "WAYLAND", "SCROLLING"]],
      ["HYPRLAND", "desktop", "0.57.2", "live", "lab matrix · ext4 + grub", "xcy://session/hyprland", "Built on the GCC 14 that stock Void ships, through the OCO patch set. No rebuilt toolchain, no shadowed libc.", ["C++", "OCO", "AQUAMARINE"]],
      ["MANGO", "desktop", "0.19.10", "live", "lab matrix · xfs + limine", "xcy://session/mango", "A master and a stack with tags, on wlroots 0.20 and scenefx. The third tiling desktop, with the same shell and theme as the others.", ["WLROOTS", "SCENEFX", "TAGS"]],
      ["SHELL", "desktop shell", "quickshell", "dev", "two lab checks open", "xcy://shell", "Bar, launcher, notifications, lock, settings and switcher: a Quickshell front end over xcy shell, a small JSON protocol. DankMaterialShell 2.1.2, Noctalia 5.7.0 and Caelestia 2.5.0 (Hyprland only) can be chosen instead.", ["QUICKSHELL 0.3.2", "JSON PROTOCOL", "DMS", "NOCTALIA", "CAELESTIA"]],
      ["LIMINE", "boot", "BIOS+UEFI", "live", "both firmwares in the lab", "xcy://boot", "The default boot loader: an entry and a fallback per kernel, the snapshots in the menu, a rescue kernel. GRUB is the other choice in the installer.", ["LIMINE", "GRUB", "SNAPSHOTS MENU"]],
      ["ROLLBACK", "state", "snapper", "live", "15 lab checks", "xcy://rollback", "Snapshots before and after every xcy update, a boot guard that starts the last good snapshot after failed boots, and xcy rollback. An update survives a power cut in the lab.", ["BTRFS", "BOOT GUARD", "XCY ROLLBACK"]],
      ["INSTALLER", "iso", "24 steps", "live", "installs in VirtualBox", "xcy://install", "xcy install --tui: the whole disk, beside another system, or by shrinking a partition. btrfs, ext4 or xfs; LUKS2; Limine or GRUB; offline from the signed repository on the ISO.", ["TUI", "OFFLINE", "LUKS2", "4 LANGUAGES"]],
      ["HARDENING", "security", "trials", "dev", "hardware checks open", "xcy://secure", "A firewall that starts protected, encrypted DNS, USB guard, AppArmor and Secure Boot with owner keys. Each risky change is a trial that reverts unless kept. xcy gate compiles one policy file to polkit rules.", ["NFTABLES", "APPARMOR", "USBGUARD", "XCY GATE"]],
      ["REAL HARDWARE", "testing", "next", "plan", "nothing has run on it yet", "xcy://hardware", "Everything above is proven in a VM. The four desktops on real GPUs, NVIDIA runtime power management, fingerprint, FIDO2 and Secure Boot still need a real machine.", ["GPU", "NVIDIA", "FIDO2", "SECURE BOOT"]],
    ];
    const st = { live: ["led live", "LAB-TESTED"], dev: ["led dev", "BUILT"], plan: ["led plan", "OPEN"] };
    $("#stackgrid").innerHTML = S.map(([n, kind, ver, s, note, url, d, tags], i) => `
      <article class="card pj rv st-${s}">
        <div class=pj-h><span class=pj-n>${String(i + 1).padStart(2, "0")}</span><span class=pj-t>${n}</span><span class=pk>${kind}</span><span class=pj-ver>${ver}</span></div>
        <div class=pj-st><span class="${st[s][0]}"></span>${st[s][1]} · ${note}</div>
        <div class=pj-url>${url}</div>
        <p class=desc>${d}</p>
        <div class=tags>${tags.map((t) => `<span>${t}</span>`).join("")}</div>
      </article>`).join("");
    const c = (k) => S.filter((x) => x[3] === k).length;
    $("#n-ship").textContent = c("live"); $("#n-dev").textContent = c("dev"); $("#n-plan").textContent = c("plan");
  })();

  /* ---------------- 05 what ships ---------------- */
  (function ships() {
    const R = "rs", O = "ov";
    const G = [
      ["compositor session", [["niri", O], ["xwayland-satellite"], ["hyprlock", O], ["ironbar"], ["walker", O]]],
      ["seat & session", [["seatd"], ["elogind"], ["dbus"], ["polkit"], ["turnstile"]]],
      ["desktop shell", [["quickshell"], ["qt6-declarative"], ["qt6-wayland"], ["qt6-svg"], ["cage"]]],
      ["session companions", [["fuzzel"], ["alacritty", R], ["swayidle"], ["swaybg"], ["dunst"], ["grim"], ["slurp"], ["wl-clipboard"], ["cliphist"], ["wlsunset"], ["polkit-gnome"], ["brightnessctl"], ["playerctl"]]],
      ["audio", [["pipewire"], ["wireplumber"], ["alsa-pipewire"], ["pulseaudio-utils"], ["rtkit"], ["libspa-bluetooth"], ["sof-firmware"], ["alsa-firmware"], ["alsa-ucm-conf"]]],
      ["portals", [["xdg-desktop-portal"], ["xdg-desktop-portal-gtk"], ["xdg-desktop-portal-gnome"]]],
      ["gpu · xcy gpu picks per machine", [["void-repo-nonfree"], ["mesa-dri"], ["vulkan-loader"], ["mesa-vulkan-radeon"], ["mesa-vulkan-intel"], ["mesa-vulkan-nouveau"], ["mesa-vaapi"], ["intel-video-accel"], ["clang"], ["lld"], ["llvm"], ["nvidia"], ["nvidia-vaapi-driver"], ["xcyos-kernel-headers", O]]],
      ["default apps", [["foot"], ["mousepad"], ["imv"], ["zathura"], ["zathura-pdf-mupdf"], ["mpv"], ["xarchiver"], ["btop"], ["pwvucontrol", R], ["tumbler"], ["ffmpegthumbnailer"]]],
      ["theme & fonts", [["qt6ct"], ["adwaita-icon-theme"], ["papirus-icon-theme"], ["gsettings-desktop-schemas"], ["dconf"], ["dejavu-fonts-ttf"], ["terminus-font"], ["noto-fonts-ttf"], ["noto-fonts-cjk"], ["noto-fonts-emoji"]]],
      ["capture & help", [["wf-recorder"], ["tesseract-ocr"], ["tesseract-ocr-eng"], ["zbar"], ["libnotify"]]],
      ["network & bluetooth", [["NetworkManager"], ["iwd"], ["wireless-regdb"], ["bluez"], ["chrony"]]],
      ["security", [["nftables"], ["usbguard"], ["unbound"], ["apparmor"], ["runit-void-apparmor"], ["gnome-keyring"]]],
      ["system services", [["socklog-void"], ["earlyoom"], ["power-profiles-daemon"], ["upower"], ["udisks2"], ["fwupd"], ["ddcutil"], ["plymouth"]]],
      ["files & media", [["gvfs"], ["gvfs-mtp"], ["gvfs-smb"], ["gvfs-afc"], ["ffmpeg"], ["gst-plugins-good1"], ["gst-plugins-bad1"], ["gst-libav"], ["xdg-user-dirs"], ["xdg-user-dirs-gtk"], ["xdg-utils"]]],
      ["gaming", [["gamemode"], ["MangoHud"], ["steam-udev-rules"]]],
      ["accessibility", [["espeakup"], ["brltty"]]],
      ["vm guests", [["qemu-ga"], ["spice-vdagent"], ["virtualbox-ose-guest"], ["open-vm-tools"]]],
      ["installer tools", [["gptfdisk"], ["ntfs-3g"], ["parted"], ["cryptsetup"]]],
      ["xcyOS", [["xcy", O], ["xcyos-base-system", O], ["xcyos-kernel", O], ["xcyos-defaults", O]]],
    ];
    const tag = { rs: "RUST", ov: "OVERLAY" };
    $("#ships-g").innerHTML = G.map(([h, ps]) => `<div class=sg><div class=sg-h><span>${h}</span><b>${ps.length}</b></div><ul>${ps.map(([p, t]) => `<li>${p}${t ? `<span class=${t}>${tag[t]}</span>` : ""}</li>`).join("")}</ul></div>`).join("");
    $("#n-pk").textContent = G.reduce((a, g) => a + g[1].length, 0);
    $("#n-grp").textContent = G.length;
  })();

  /* ---------------- 06 installer TUI ---------------- */
  (function installer() {
    const el = $("#tui"), hold = gate(el);
    const steps = ["welcome", "keyboard", "desktop", "shell", "disk", "strategy", "layout", "account", "encryption", "review", "install", "done"];
    let token = 0, started = false;
    function frame(i, main) {
      el.innerHTML = `<div class=tui-side>${steps.map((s, k) => `<div class="${k < i ? "done" : k === i ? "act" : "todo"}">${s}</div>`).join("")}</div>
        <div class=tui-main>${main}<div class=tui-foot><span>XCY INSTALL · ${i + 1}/${steps.length}</span><span>↑↓ move · ENTER select · ESC back</span></div></div>`;
    }
    const opts = (title, list, sel, note = "") => `<b class=th>${title}</b>${list.map((o, k) => `<div class="opt${k === sel ? " sel" : ""}">${k === sel ? "▸ " : "  "}${o}</div>`).join("")}${note ? `<div class=log>${note}</div>` : ""}`;
    async function play() {
      const my = ++token; const ok = () => my === token; const w = (ms) => sleep(RM ? 0 : ms).then(hold);
      frame(0, `<b class=th>Install xcyOS</b><div class=row><span>live session</span><b>labwc · 2560×1440</b></div><div class=row><span>hypervisor</span><b>kvm · guest agent on</b></div><div class=row><span>repository</span><b>/xcyos/repo · signed · offline</b></div><div class=row><span>firmware</span><b>UEFI</b></div>`); await w(1400); if (!ok()) return;
      frame(1, opts("Keyboard layout", ["us", "us-intl", "de", "fr"], 0, "Sets the console keymap and the desktop layout.")); await w(900); if (!ok()) return;
      for (const s of [0, 1, 2, 3, 0]) { frame(2, opts("Desktop", ["niri", "Hyprland", "mango", "labwc"], s, "The Wayland compositor you log in to.")); await w(380); if (!ok()) return; }
      for (const s of [0, 1, 2, 0]) { frame(3, opts("Desktop shell", ["xcyOS shell", "DankMaterialShell", "Noctalia"], s, "Only the shells that run on this desktop are offered.")); await w(420); if (!ok()) return; }
      for (const s of [0, 1, 0]) { frame(4, opts("Target disk", ["nvme0n1  1.8 TiB  Samsung 990 PRO", "sda      476 GiB  Crucial MX500"], s, "Everything after this applies to it.")); await w(500); if (!ok()) return; }
      for (const s of [1, 2, 0]) { frame(5, opts("Disk strategy", ["Erase the whole disk", "Install alongside", "Shrink a partition"], s, "Nothing is erased until you confirm.")); await w(520); if (!ok()) return; }
      frame(6, opts("Disk layout", ["btrfs · snapshots · @ @home @snapshots @log @cache", "ext4", "xfs"], 0, "boot loader limine · swap: zram only")); await w(1000); if (!ok()) return;
      frame(7, `<b class=th>Administrator account</b><div class=row><span>name</span><b>xcy</b></div><div class=row><span>administrator tool</span><b>sudo</b></div><div class=row><span>login shell</span><b>bash</b></div>`); await w(1000); if (!ok()) return;
      frame(8, opts("Disk encryption", ["LUKS2", "none"], 0, "You type its passphrase at every boot.")); await w(1000); if (!ok()) return;
      frame(9, `<b class=th>Review</b><div class=row><span>desktop</span><b>niri · xcyOS shell · labwc fallback</b></div><div class=row><span>disk</span><b>nvme0n1 · whole disk · LUKS2 · btrfs</b></div><div class=row><span>boot</span><b>limine · UEFI</b></div><div class=log>Last safe point, nothing written yet.</div>`); await w(1300); if (!ok()) return;
      const L = ["partition: gpt · esp + root", "filesystems: luks2 (argon2id) · mkfs.btrfs", "filesystems: subvol @ @home @snapshots @log @cache", "mount: /mnt · /mnt/boot", "packages: xbps-install -R /xcyos/repo · offline", "packages: signatures checked against the ISO's keys", "configure: services, users, snapper, zram", "configure: xcy gpu plan for this machine", "bootloader: limine bios + uefi", "bootloader: menu with fallback and snapshots"];
      for (let p = 0; p <= 100; p += 2) {
        const n = Math.floor((p / 100) * L.length);
        frame(10, `<b class=th>Installing xcyOS</b><div class=row><span>progress</span><b>${p}%</b></div><div class=bar><i style="width:${p}%"></i></div><div class=log>${L.slice(Math.max(0, n - 6), n).map((l) => "› " + l).join("\n")}</div>`);
        await w(90); if (!ok()) return;
      }
      frame(11, `<b class=th>xcyOS is installed.</b><div class=row><span>boot loader</span><b>limine · fallback · snapshots</b></div><div class=row><span>updates</span><b>snapshotted by xcy update</b></div><div class=row><span>next</span><b>power off · remove the medium</b></div><div class=log>  failed boots start the last good snapshot</div>`);
    }
    $("#tui-replay").onclick = play;
    whenVisible(el, () => { if (!started) { started = true; play(); } });
  })();

  /* ---------------- 08 xcy ---------------- */
  (function xcy() {
    const C = [["install --tui", "24 steps, offline"], ["update", "detached · snapshots · resumable"], ["rollback", "make a snapshot the system"], ["doctor", "post-boot checks"], ["session set", "labwc · niri · hyprland · mango"], ["shell use", "xcyos · dms · noctalia · caelestia"], ["gpu plan", "driver per machine"], ["kernel add", "void's kernels beside ours"], ["gate", "one policy → polkit rules"], ["firewall", "nftables, protected from the start"], ["settings", "pages as data"], ["theme set", "one theme, every surface"], ["sync --check", "drift gate, writes nothing"], ["iso build", "limine two-pass iso"], ["iso offline-repo", "closure, index, sign"], ["lab all", "install once, clone, test"], ["challenge rebuild", "signed attestation"], ["selftest", "391 checks, any host"]];
    const el = $("#cmds");
    el.innerHTML = C.map(([c, d]) => `<div><b>xcy ${c}</b><span>${d}</span></div>`).join("");
    let i = 0; const rows = $$("div", el);
    let hl = 0;
    if (!RM) whenVisible(el, () => { if (!hl) hl = setInterval(() => { rows[(i + rows.length - 1) % rows.length].classList.remove("hl"); rows[i].classList.add("hl"); i = (i + 1) % rows.length; }, 900); }, () => { clearInterval(hl); hl = 0; });
    $$("[data-count]").forEach((n) => whenVisible(n, () => {
      if (n.dataset.done) return; n.dataset.done = 1;
      const to = +n.dataset.count, suf = n.dataset.suffix || ""; const t0 = performance.now();
      (function f(t) { const p = Math.min(1, (t - t0) / 1200), v = Math.round(to * (1 - Math.pow(1 - p, 3))); n.textContent = v + (p === 1 ? suf : ""); if (p < 1) requestAnimationFrame(f); })(t0);
    }));
  })();

  /* ---------------- 10 roadmap ----------------
     every step comes from docs/PLAN.md, docs/DECISIONS.md, docs/LAB.md and the December audits on main;
     [1] = done in the repo or proven in the lab VM, [0] = open. The meter is the share of done steps. */
  (function road() {
    const P = [
      ["PHASE 0", "Foundation", "done", "Tear the reference distros apart, bring the Rust plane in, and get every gate green before a single image is built.", [
        [1, "Two reference ISOs torn down", "Odyssey Reise RC and Ryoku Void 1.0.9 inventoried package by package, then compared feature by feature.", "ANALYSIS.md · PARITY.md"],
        [1, "Odyssey rebuilt byte-identical", "The recreation pipeline reproduced the Reise RC image bit for bit in the local lab, and Ryoku 1.0.9 alongside it.", "RECREATION-UPDATE.md"],
        [1, "xCy toolchain in place", "One std-only Rust plane behind the xcy command: 22 crates, with 59 inherited decisions and 47 of xcyOS's own (ADR-X01 to X47).", "DECISIONS.md"],
        [1, "Native image forensics", "xcy inspect reads El Torito, MBR/GPT, squashfs and embedded kernel configs std-only; its output matched the lab's reference tools on both ISOs.", "ADR-X10"],
        [1, "The December audits", "Two audits read the tree against the real target. Every defect found is written down with its fix and the test that now catches it.", "AUDIT-2026-12-09.md"],
        [1, "Gates green, locally", "fmt, clippy on the Windows and Linux targets, 1197 tests on Windows and 1233 on Linux, xcy selftest 391 checks, the analysis tool in strict mode. No CI minutes.", "ADR-X12"],
      ]],
      ["PHASE 1", "A buildable ISO on stock Void", "now", "The tooling became a real image: pinned mklive, an offline signed repository, Limine, and boot QA that reads the serial console. Real hardware is what is left.", [
        [1, "Pinned void-mklive fork", "A pinned void-mklive with two patches: the volume label and offline repository hook, and the xcyos-kernel package option.", "FORK.md"],
        [1, "Offline repo + Limine pass", "xcy iso offline-repo builds the signed closure; xcy iso build adds the Limine pass and verifies the structure of every image it writes.", "ADR-X03"],
        [1, "The ISO builds in the lab", "One image from the 42-template overlay, built in the local lab VM, with every desktop in its offline repository.", "ADR-X18"],
        [1, "Boot QA on BIOS and UEFI", "console=ttyS0 on every live entry, so xcy iso qa --vbox reads the boot verdicts of both firmwares from a log; all seven boot menu entries are booted in turn.", "ADR-X06 · X11"],
        [1, "The installed system passes its checks", "xcy lab services: every boot service, the user's groups, the system commands and AppArmor after a reboot. 67 checks, each reported on its own.", "LAB.md"],
        [0, "Real hardware", "Nothing has run on a real machine yet: the four desktops on real GPUs and NVIDIA runtime power management come next.", "PLAN.md"],
      ]],
      ["PHASE 2", "Install, update, rollback", "done", "The Ryoku model on Void, proven in the lab VM: an offline installer, snapshotted updates, and a way back when a boot never reaches the desktop.", [
        [1, "xcy install with the screens", "Three disk strategies, three filesystems, LUKS2, two boot loaders and an optional swap file with hibernation, behind 24 steps in four languages.", "ADR-X19 · X46"],
        [1, "Installed and booted in a VM", "The install runs through the installer's own screens onto a virtual disk, powers off from the done screen, and the installed system boots.", "ADR-X33"],
        [1, "xcy update", "Detached from the terminal, resumable, with snapper snapshots before and after. An update survives a power cut in the middle.", "ADR-X05 · X25"],
        [1, "Boot guard in two stages", "Failed boots are counted from the initramfs on. Two unconfirmed boots start the last good snapshot or the rescue kernel; the menu lists the snapshots.", "ADR-X27 · X31"],
        [1, "xcy rollback and xcy track", "xcy rollback makes a snapshot the system and keeps the old root; --to TAG moves the package set to a frozen release from a signed ledger.", "ADR-X05"],
        [1, "The install matrix", "Hyprland on ext4 with GRUB, mango on xfs, labwc on btrfs with LUKS and niri on BIOS are installed and booted; an install also survives a power cut and a network cut.", "LAB.md"],
      ], "proven in the lab"],
      ["PHASE 3", "Desktop identity", "now", "One shell and one theme across four desktops, applied by xcy. The look itself is still a placeholder.", [
        [1, "The xcyOS shell", "Bar, launcher, notifications, lock, settings and switcher on Quickshell, supervised and restarted when it fails.", "ADR-X20 · X25"],
        [1, "One theme on every surface", "GTK, Qt, cursor, terminals, the boot menu, the greeter and the splash follow one theme, and a theme can be made from a wallpaper.", "ADR-X22"],
        [1, "Welcome, keys and settings", "The welcome guide, the key sheet, settings pages as data, capture, night light, clipboard, display profiles and file search.", "ADR-X26 · X30"],
        [1, "Three third-party shells", "DankMaterialShell 2.1.2, Noctalia 5.7.0 and Caelestia 2.5.0 (Hyprland only) as choices beside the xcyOS shell.", "ADR-X29"],
        [0, "Open shell checks", "The DankMaterialShell launcher key timed out in the headless test, and Caelestia has not been run: it needs Hyprland on a real GPU.", "PLAN.md"],
        [0, "Look and feel", "Palette, logo and wallpaper are still placeholders.", "PLAN.md"],
      ]],
      ["PHASE 4", "Toolchain channel", "next", "Only if it is ever needed: newer compilers as an opt-in channel, never a rebuilt base.", [
        [1, "No rebuilt toolchain today", "Hyprland 0.57.2 builds with a small patch set on the GCC 14 that Void already ships.", "ADR-X01"],
        [1, "xcy builds with Void's rust", "The workspace is pinned to Rust 1.99, the version Void packages, so the xcy package builds on Void itself.", "ADR-X13"],
        [1, "Forks shadowed, not patched in", "Own forks use ignorepkg + virtualpkg; xbps ignores linux and linux-headers so the kernel stays ours.", "ADR-X02"],
        [0, "Opt-in GCC 15 repository", "An optional repository for packages that need C++26. It waits until something needs it.", "PLAN.md"],
        [0, "Follow Void upstream", "Track whether Void moves to GCC 15 first, and drop the channel if it does.", "PLAN.md"],
        [0, "Never a patched libxbps", "Any forked package goes through ignorepkg + virtualpkg, so the package manager stays stock.", "PLAN.md"],
      ]],
      ["PHASE 5", "Hardening", "now", "Locked down without breaking it: each risky change is a trial that reverts unless you keep it.", [
        [1, "Network protection", "A firewall that starts protected, a VPN kill switch, and encrypted DNS with DNSSEC checked.", "xcy-net"],
        [1, "Device and process guards", "USB guard, an AppArmor switch and a hardened malloc option, each turned on as a trial.", "xcy-secure"],
        [1, "Secure Boot and sign-in hardware", "Secure Boot with owner keys through xcy secureboot, plus fingerprint and security-key sign-in.", "ADR-X27"],
        [1, "Evidence", "Crash capture, service logs and a redacted report bundle; SOURCE_DATE_EPOCH from the commit and xcy challenge manifests.", "xcy-challenge"],
        [0, "LUKS recovery key and TPM unlock", "A recovery key for encrypted installs and unlocking with the TPM.", "PLAN.md"],
        [0, "Hardware-only checks", "Fingerprint, FIDO2, Secure Boot and 32-bit UEFI can only be proven on real machines.", "PLAN.md"],
      ]],
    ];
    const lab = { done: "complete", now: "in progress", next: "planned" };
    const el = $("#road");
    el.innerHTML = P.map(([n, t, s, sum, items, label]) => {
      const d = items.filter((x) => x[0]).length, p = Math.round((d / items.length) * 100);
      return `<div class="ph ${s} rv"><div class=ph-h><span class=ph-n>${n}</span><span class=ph-t>${t}</span><span class=ph-s>${label || lab[s]}</span><span class=ph-c>${d}/${items.length} done</span></div>
        <p class=ph-sum>${esc(sum)}</p>
        <ol class=ph-l>${items.map(([ok, h, txt, ref]) => `<li class="${ok ? "ok" : "op"}"><span class=ph-g aria-label="${ok ? "done" : "open"}">${ok ? "✓" : "○"}</span><div><b>${esc(h)}</b><span class=ph-r>${esc(ref)}</span><p>${esc(txt)}</p></div></li>`).join("")}</ol>
        <div class=meter><i data-w="${p}"></i></div></div>`;
    }).join("");
    whenVisible(el, () => $$(".meter i", el).forEach((m) => (m.style.transform = `scaleX(${m.dataset.w / 100})`)));
    const all = P.flatMap((x) => x[4]), dn = all.filter((x) => x[0]).length, pc = Math.round((dn / all.length) * 100);
    const tb = $("#tel-bar"), tp = $("#tel-pipe");
    if (tb) tb.style.setProperty("--p", pc + "%");
    if (tp) tp.textContent = `${dn} of ${all.length} roadmap steps done · ${pc}%`;
  })();

  /* ---------------- card life: rails, corners, grid sweep, edge glow, tilt (xcy.cx) ---------------- */
  (function cards() {
    const SEL = ".card, .mon-frame, .hero-frame, .cmd, .faq details";
    $$(SEL).forEach((el, i) => {
      if (el.querySelector(":scope > .fx-rail")) return;
      el.classList.add("fx");
      el.style.setProperty("--rail-d", (-(i * 1.37) % 9).toFixed(2) + "s");
      if (i % 2) el.style.setProperty("--rail-dir", "reverse");
      const add = (cls) => { const n = document.createElement("i"); n.className = cls; n.setAttribute("aria-hidden", "true"); if (cls[1] === "x" && cls !== "fx-rail") n.appendChild(document.createElement("b")); el.prepend(n); };
      add("fx-grid"); add("fx-edge"); add("fx-rail"); add("c tr"); add("c br");
    });
    if (RM) return;
    const fine = matchMedia("(pointer: fine)").matches;
    $$(".card, .mon-frame, .hero-frame").forEach((el) => {
      const tilt = fine && !el.closest(".faq") && !el.classList.contains("hero-frame");
      let cx = 0, cy = 0, q = 0, lit0 = 0, r = null, re = -1;
      const k = el.classList.contains("mon-frame") ? 2.4 : el.classList.contains("src") ? 4 : 5.2, st = el.style;
      // the sheen and the lit edge are two small discs of light, each its own layer, moved by a short
      // transform transition: following the pointer never repaints or restyles the card, and the
      // compositor does the travelling (a bare transform write would re-layerize the page each frame).
      // The tilt angles are registered as non-inherited in the stylesheet, so they restyle the card alone.
      const sheen = $(":scope > .fx-grid > b", el).style, edge = $(":scope > .fx-edge", el).style, lit = $(":scope > .fx-edge > b", el).style;
      const apply = () => {
        q = 0;
        if (re !== epoch) { re = epoch; r = el.getBoundingClientRect(); }
        const x = (cx - r.left) / r.width, y = (cy - r.top) / r.height;
        sheen.transform = lit.transform = `translate3d(${(cx - r.left).toFixed(1)}px,${(cy - r.top).toFixed(1)}px,0)`;
        // edge proximity 0..1: strongest when the pointer is near a border
        const ed = 1 - Math.min(x, 1 - x, y, 1 - y) * 2; edge.setProperty("--ed", Math.max(0, ed * ed).toFixed(3));
        if (tilt) { st.setProperty("--tx", ((x - 0.5) * k).toFixed(2) + "deg"); st.setProperty("--ty", ((0.5 - y) * k).toFixed(2) + "deg"); }
      };
      el.addEventListener("pointermove", (e) => { cx = e.clientX; cy = e.clientY; if (!q) q = requestAnimationFrame(apply); }, { passive: true });
      // on enter the lights are placed first, while they have no transition, and the card lights up a
      // frame later: they appear under the pointer instead of flying in from where they were left
      el.addEventListener("pointerenter", (e) => {
        cx = e.clientX; cy = e.clientY; cancelAnimationFrame(q); re = -1; apply();
        cancelAnimationFrame(lit0); lit0 = requestAnimationFrame(() => { lit0 = 0; el.classList.add("on"); if (tilt) el.classList.add("tilt"); });
      });
      el.addEventListener("pointerleave", () => { cancelAnimationFrame(q); cancelAnimationFrame(lit0); q = lit0 = 0; el.classList.remove("on"); if (tilt) { st.setProperty("--tx", "0deg"); st.setProperty("--ty", "0deg"); } edge.setProperty("--ed", "0"); });
    });

    // decode effect on titles (xcy.cx .dc): scramble then lock left to right
    const SCR = "▒▓░/\\|-+=<>*x◆#%01ｱｶｻ";
    function decode(el) {
      if (el.dataset.dec === "1") return; el.dataset.dec = "1";
      const fin = el.dataset.txt || (el.dataset.txt = el.textContent);
      let f = 0; const n = fin.length;
      const id = setInterval(() => {
        f++; const lock = Math.floor(f * n / 14);
        el.textContent = [...fin].map((ch, i) => (i < lock || ch === " " ? ch : SCR[(Math.random() * SCR.length) | 0])).join("");
        if (lock >= n) { clearInterval(id); el.textContent = fin; el.dataset.dec = "0"; }
      }, 32);
    }
    $$(".pj-t, .mt, .lin-n, .ph-t, .mon-t, .cta-t").forEach((t) => {
      if (t.children.length) return;
      const host = t.closest(".card, .monitor, .ph") || t;
      host.addEventListener("pointerenter", () => decode(t));
    });
    // decode each section head once as it scrolls in
    const once = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { const sp = e.target.lastChild; if (sp && sp.nodeType === 3) { const s2 = document.createElement("b"); s2.className = "sx"; s2.textContent = sp.textContent; e.target.replaceChild(s2, sp); decode(s2); } else if (e.target.querySelector(".sx")) decode(e.target.querySelector(".sx")); once.unobserve(e.target); } }), { threshold: 0.6 });
    $$(".sech").forEach((h) => once.observe(h));

    // spotlight in the stack strip counters and package lists
    $$(".sg li, .lin li, .ph li, .pf").forEach((li) => li.addEventListener("pointerenter", () => { li.classList.remove("ping"); void li.offsetWidth; li.classList.add("ping"); }));
  })();

  /* ---------------- offscreen: skip rendering whole sections until they near the viewport ----------------
     measured first, so each block reserves its real height and anchors and the scrollbar never jump */
  if ("contentVisibility" in document.documentElement.style) later(() => {
    const B = $$(".mani, #stackgrid, .tune, .verify, .lineage, .faq");
    const hs = B.map((b) => b.offsetHeight);
    B.forEach((b, i) => { b.style.containIntrinsicSize = `auto ${hs[i]}px`; b.classList.add("cv"); });
  });

  /* ---------------- offscreen: pause CSS animations (rails, leds, cursors, dashes, ticker) ---------------- */
  // An infinite animation runs on the compositor only while its element is visibly painted. Under a card
  // that is still waiting to reveal (opacity 0) or is off screen it falls back to the main thread and
  // forces a style pass every frame, so it only plays when neither is true.
  // One pass serves every observer: the class changes of a frame land first, then on the next frame the
  // document's CSS animations are listed once (that call flushes style, which the frame needed anyway)
  // and each is paused or resumed. What was last asked of an animation is remembered, because reading
  // playState would flush style again for every one of them.
  const held = new WeakSet(); let wq = 0;
  const wake = () => { if (!wq) wq = requestAnimationFrame(() => {
    wq = 0;
    if (!document.getAnimations) return;
    for (const a of document.getAnimations()) {
      if (!a.animationName) continue;                             // CSS animations only, not transitions
      const el = a.effect && a.effect.target;
      if (!el) continue;
      const run = !el.closest(".zz, .rv:not(.in)");
      if (run && held.has(a)) { held.delete(a); a.play(); } else if (!run && !held.has(a)) { held.add(a); a.pause(); }
    }
  }); };
  (function sleepers() {
    // the class alone is not enough: inside a content-visibility block that the browser is skipping,
    // style is never recomputed, so a paused rule never lands and the animation keeps ticking the
    // main thread every frame. Pausing the Animation objects directly works whatever the style state.
    const zio = new IntersectionObserver((es) => {
      for (const e of es) e.target.classList.toggle("zz", !e.isIntersecting);
      wake();
    }, { rootMargin: "120px 0px" });
    $$(".fx, .monitor, .ph, .lin, .lin-merge, .ticker-outer, .hero-frame, .road").forEach((e) => zio.observe(e));
  })();

  /* ---------------- lineage merge lines: marching dashes ----------------
     an SVG stroke animation can never run on the compositor, so as CSS it forced a style pass every
     frame; stepping it by hand at the same 8 steps per 1.2 s costs ~7 small updates a second, on screen only */
  (function dashes() {
    const svg = $(".lin-merge"); if (!svg || RM) return;
    const path = $("path", svg); let o = 0, id = 0;
    whenVisible(svg, () => { if (!id) id = setInterval(() => { o = (o + 1) % 8; path.style.strokeDashoffset = -o; }, 150); }, () => { clearInterval(id); id = 0; });
  })();

  /* ---------------- copy buttons ---------------- */
  $$(".cp").forEach((b) => (b.onclick = () => {
    const t = b.parentElement.textContent.replace(/^\$\s*/, "").replace(/copy$|copied$/, "").trim();
    navigator.clipboard?.writeText(t).then(() => { b.textContent = "copied"; setTimeout(() => (b.textContent = "copy"), 1200); });
  }));

  /* ---------------- reveal + nav highlight ---------------- */
  $$(".card, .monitor, .faq details, .sech").forEach((e) => e.classList.add("rv"));
  const rio = new IntersectionObserver((es) => {
    const on = es.filter((e) => e.isIntersecting);
    for (const e of on) { e.target.classList.add("in"); rio.unobserve(e.target); }
    if (on.length) wake();
  }, { threshold: 0.08 });
  $$(".rv").forEach((e) => rio.observe(e));
  const navs = $$(".nv");
  // every section head lights the nav entry it belongs to (sections without their own entry, like tuning
  // or xcy, light the nearest one above them), so the highlight is never stale between entries
  const owner = new Map(); let curNav = "";
  $$(".sech").forEach((h) => { if (navs.some((n) => n.getAttribute("href") === "#" + h.id)) curNav = "#" + h.id; owner.set(h, curNav); });
  const sio = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { const id = owner.get(e.target); navs.forEach((n) => n.classList.toggle("on", n.getAttribute("href") === id)); } }), { rootMargin: "-40% 0px -55% 0px" });
  owner.forEach((_, h) => sio.observe(h));
})();
