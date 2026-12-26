// Reads the facts the pages show out of a checkout of xcyOS/xcyOS, so a page never carries
// a list someone typed by hand: lib/data/facts.json.
//   node scripts/facts.mjs [checkout] [ref]      (default ../xcyos origin/main)
// Every list is parsed from the file that owns it in the tree. A parser that finds nothing stops the
// run: the format moved, and an empty page would be the only other sign. Rows that name a part the
// project retired are left out (lib/mask.mjs).
import { execFileSync } from "node:child_process";
import { readFileSync, writeFileSync } from "node:fs";
import { readTree } from "./git.mjs";
import { brand } from "../lib/brand.mjs";
import { RETIRED, clean } from "../lib/mask.mjs";
import { told } from "../lib/shown.mjs";

const DIR = process.argv[2] || "../xcyos", REF = process.argv[3] || "origin/main";
const git = (...a) => execFileSync("git", ["-C", DIR, ...a], { maxBuffer: 1 << 28, encoding: "utf8" });
// everything below asks for the names the site shows, whichever ones the tree has
const TREE = new Map(readTree(DIR, REF).map((f) => [brand(f.path), f.body]));
const read = (p) => { const b = TREE.get(p); if (!b) throw new Error(`facts: ${p} is not in the tree any more`); return brand(b.toString("utf8"), !/\.(c|h|patch|diff|glsl|frag)$/.test(p)); };
const lines = (p) => read(p).split("\n");
const PATHS = [...TREE.keys()];
const ok = (row) => { const text = typeof row === "string" ? row : JSON.stringify(row); return !RETIRED.test(text) && told(text); };
let dropped = 0;
/** the rows that may be shown; fails when a parser came back empty */
function rows(what, list) {
  if (!list.length) throw new Error(`facts: no ${what} found: the source file's format moved`);
  const kept = list.filter(ok);
  dropped += list.length - kept.length;
  return kept;
}
const md = (s) => s.replace(/\[([^\]]+)\]\([^)]*\)/g, "$1").replace(/\*\*/g, "").replace(/\\\|/g, "|").trim();
const strs = (s) => [...s.matchAll(/"((?:[^"\\]|\\.)*)"/g)].map((m) => m[1].replace(/\\"/g, '"').replace(/\\\\/g, "\\"));

// ---- the tree: every file with its lines, as scripts/snapshot.mjs already counted them ----
const files = JSON.parse(readFileSync(".cache/files.json", "utf8")).map(([path, size, n]) => ({ path: brand(path), size, n }));
const total = files.reduce((a, f) => a + f.n, 0);
function sum(prefix, depth) {
  const by = new Map();
  for (const f of files) {
    if (!f.path.startsWith(prefix)) continue;
    const rest = f.path.slice(prefix.length).split("/");
    if (rest.length <= depth) continue;
    const k = rest.slice(0, depth).join("/"), v = by.get(k) || { k, n: 0, f: 0 };
    v.n += f.n; v.f++; by.set(k, v);
  }
  return [...by.values()].sort((a, b) => b.n - a.n);
}
const dirs = sum("", 1).map((d) => ({ ...d, kids: sum(d.k + "/", 1) }));
const rust = files.filter((f) => f.path.endsWith(".rs"));
const largest = [...rust].sort((a, b) => b.n - a.n).slice(0, 14).map((f) => ({ path: f.path, n: f.n }));

// ---- history ----
const commits = [];
for (const rec of git("log", "--format=%x01%H%x00%aI%x00%s%x00%b%x02", "--numstat", REF).split("\x01").slice(1)) {
  const [head, stat] = rec.split("\x02"), [sha, date, subject, body] = head.split("\0");
  const st = stat.trim().split("\n").filter(Boolean).map((l) => l.split("\t"));
  const areas = {};
  let add = 0, del = 0;
  for (const [a, d, p] of st) { add += +a || 0; del += +d || 0; const k = brand(p.replace(/\{[^{}]* => ([^{}]*)\}/, "$1").replace(/^.* => /, "")).split("/")[0]; areas[k] = (areas[k] || 0) + 1; }
  commits.push({ sha, date, subject: ok(subject) ? clean(subject) : "(subject not shown)", body: ok(body) ? body.trim().split("\n").map(clean).join("\n") : "", files: st.length, add, del, areas: Object.entries(areas).sort((a, b) => b[1] - a[1]).slice(0, 4).map((x) => x[0]) });
}

// ---- oxcy: its commands, gates and crates ----
const cmdSrc = read("tools/crates/oxcy-common/src/commands.rs");
const commands = [];
for (const sec of cmdSrc.slice(cmdSrc.indexOf("pub const SECTIONS")).split(/\n {4}Section \{/).slice(1)) {
  const title = sec.match(/title: "([^"]+)"/)[1];
  for (const c of sec.split(/\n {12}Command::new\(/).slice(1)) {
    const name = c.match(/^"([^"]+)"/)[1], summary = strs(c.match(/\.summary\(("(?:[^"\\]|\\.)*")\)/)?.[1] ?? "")[0] ?? "";
    const own = [...c.matchAll(/\br\("((?:[^"\\]|\\.)*)", (\w+), "((?:[^"\\]|\\.)*)"\)/g)].map((m) => ({ c: m[1], k: m[2].toLowerCase(), w: m[3] }));
    const cls = own[0]?.k ?? (/\.system\(\)/.test(c) ? "system" : "read");
    commands.push({ s: title, c: name, k: cls, w: summary, sub: own.filter((r) => r.c !== name && ok(r)) });
  }
}
const gateSrc = read("tools/crates/oxcy-ops/src/selftest.rs");
const gates = [...gateSrc.matchAll(/gate!\s*\{?\s*\(?\s*"([^"]+)",\s*"([^"]+)",[\s\S]*?"((?:[^"\\]|\\.)*)"/g)].map((m) => ({ id: m[1], area: m[2], w: m[3].replace(/\\\n\s*/g, "") }));
for (const m of read("tools/crates/oxcy-ops/src/selftest/invariants.rs").matchAll(/\bg\(\s*"([\w-]+)",\s*"(\w+)",\s*"((?:[^"\\]|\\.)*)"/g)) gates.push({ id: m[1], area: m[2], w: m[3] });
for (const m of gateSrc.matchAll(/\brust\(\s*"(rust-[\w-]+)",[^"]*(?:"cargo[\w-]*"\),\s*)?"((?:[^"\\]|\\.)*)"/g)) gates.push({ id: m[1], area: "rust", w: m[2] });
const services = [...read("tools/crates/oxcy-distro/src/distro.rs").matchAll(/^ {4}(?:\/\/ (.+)\n {4})?svc_row\("([\w-]+)", Activation::(\w+)/gm)].map((m) => ({ n: m[2], on: { Boot: "every boot", EnableOnce: "on, off stays off", Conditional: "when it applies", OnDemand: "on demand" }[m[3]], w: (m[1] ?? "").replace(/ \(ADR.*$/, "") }));
const crateDirs = (root) => PATHS.filter((p) => p.startsWith(root) && p.endsWith("/Cargo.toml") && !p.includes("/fuzz/"));
const crates = [];
for (const p of [...crateDirs("tools/"), ...crateDirs("xcywm/")]) {
  const t = read(p), name = t.match(/^\[package\][\s\S]*?^name = "([^"]+)"/m)?.[1];
  if (!name) continue;
  const at = p.replace("/Cargo.toml", ""), deps = [...t.matchAll(/^((?:oxcy|xcywm)[\w-]*)(?:\.workspace)?\s*=/gm)].map((m) => m[1]);
  const inside = crateDirs(at + "/").map((x) => x.replace("Cargo.toml", "")).filter((x) => x !== at + "/");
  const n = rust.filter((f) => f.path.startsWith(at + "/") && !inside.some((i) => f.path.startsWith(i))).reduce((a, f) => a + f.n, 0);
  crates.push({ name, at, n, deps: [...new Set(deps)].filter((d) => d !== name), w: (t.match(/^description = "([^"]+)"/m)?.[1] ?? "").replace(/^xcyOS (?:toolchain|ISO plane:|live-system plane:)\s*[—-]?\s*/, "").replace(/ \((?:GX3 of the plan|plan UPD|v8[^)]*)\)/g, "").replace(/ engine \(v8\)/, " engine") });
}

// ---- decisions ----
const adrs = [];
{
  const all = lines("docs/DECISIONS.md");
  all.forEach((l, i) => {
    const m = l.match(/^## (ADR-X?\d+)\s*[—-]\s*(.+)$/);
    if (!m) return;
    const near = all.slice(i, i + 5).join("\n");
    adrs.push({ id: m[1], t: md(m[2].replace(/\s*\(\d{4}-\d\d-\d\d\)\s*$/, "")), d: near.match(/20\d\d-\d\d-\d\d/)?.[0] ?? "", l: i + 1 });
  });
}

// ---- the kernel ----
const KF = "system/srcpkgs/linux-xcyos/files/";
const policy = [];
{
  let group = null, why = [], flushed = true;
  for (const l of lines(KF + "xcyos-tweaks.cfg")) {
    const g = l.match(/^# --- \d+\.\s*(.+?)\s*-*$/), o = l.match(/^--(enable|disable|module|set-val|set-str)\s+(\S+)\s*(\S*)/);
    if (g) { group = { g: g[1], items: [] }; policy.push(group); why = []; flushed = true; } else if (o && group) { group.items.push({ s: o[2], v: o[1] === "enable" ? "y" : o[1] === "disable" ? "n" : o[1] === "module" ? "m" : o[3].replace(/"/g, ""), w: flushed ? "" : why.join(" ") }); flushed = true; why = []; } else if (l.startsWith("#") && group) { if (flushed) why = []; flushed = false; why.push(l.replace(/^#\s?/, "")); } else if (!l.trim()) { why = []; flushed = true; }
  }
}
const patches = lines(KF + "patchsets.list").map((l) => l.match(/^(take|defer|skip)\s+\S+\s+(\S+?)\.patch(?:\s+[0-9a-f]{64})?\s*#\s*(.+)$/)).filter(Boolean).map((m) => ({ v: m[1], p: m[2], w: m[3] }));
const lock = lines(KF + "upstream.env").map((l) => l.match(/^_XCYOS_(\w+)="([^"]*)"/)).filter((m) => m && m[2]).map((m) => ({ k: m[1], v: m[2] }));

// ---- the defaults ----
const D = "system/srcpkgs/oxcy-defaults/files/";
function sysctl(file) {
  const out = [];
  let why = "", group = "";
  for (const l of lines(D + file)) {
    const g = l.match(/^# --- (.+?) -*$/), kv = l.match(/^([\w.*/-]+)\s*=\s*(.+)$/);
    if (g) { group = g[1]; why = ""; } else if (kv) { out.push({ k: kv[1], v: kv[2].trim(), w: why, g: group }); why = ""; } else if (/^\s*#/.test(l)) { if (/^\s+#/.test(l) && out.length && !why) out[out.length - 1].w += " " + l.trim().replace(/^#\s*/, ""); else why += (why ? " " : "") + l.replace(/^#\s*/, ""); } else why = "";
  }
  return out;
}
const firstWords = (p) => { const c = lines(p).filter((l) => /^\s*[#/]/.test(l) && !/^#!|SPDX/.test(l)).slice(0, 3).map((l) => l.replace(/^\s*[#/]+\s?/, "")).join(" "); return clean(c.length > 190 ? c.slice(0, 187).replace(/\s\S*$/, "") + "…" : c); };
const defaults = PATHS.filter((p) => p.startsWith(D) && !p.slice(D.length).includes("/") && /\.(conf|rules|toml|list)$/.test(p)).map((p) => ({ p, f: p.slice(D.length), w: firstWords(p) })).filter((x) => x.w);


// ---- the desktop ----
function tables(path) {
  const out = [];
  let h = "", t = null;
  for (const l of lines(path)) {
    const m = l.match(/^#{2,4} (.+)$/);
    if (m) { h = md(m[1]); t = null; } else if (l.startsWith("|")) {
      const cells = l.slice(1).replace(/\|\s*$/, "").split(/(?<!\\)\|/).map(md);
      if (!t) { t = { h, head: cells, rows: [] }; out.push(t); } else if (!/^:?-+:?$/.test(cells[0])) t.rows.push(cells);
    } else t = null;
  }
  return out.map((x) => ({ ...x, rows: x.rows.filter(ok) }));
}
const bindings = tables("xcywm/compositor/README.md").filter((t) => t.head[0] === "Input");
const shell = tables("xcywm/shell/README.md");
const config = [];
{
  let sec = null, key = null;
  for (const l of lines("xcywm/compositor/docs/config.md")) {
    const s = l.match(/^## (.+)$/), k = l.match(/^### `(.+)`$/);
    if (s) { sec = { s: s[1].replace(/`/g, ""), keys: [] }; config.push(sec); key = null; } else if (k && sec) { key = { k: k[1], d: "", w: "" }; sec.keys.push(key); } else if (key && /^Default: /.test(l)) key.d = l.slice(9).replace(/`/g, ""); else if (key && !key.w && l.trim() && !/^[-|`]/.test(l)) key.w = md(l).replace(/`/g, "");
  }
}
const short = (s, n) => (s.length <= n ? s : s.slice(0, n).replace(/\s+\S*$/, "") + "…");
for (const s of config) for (const k of s.keys) { k.w = short(k.w.split(/(?<=\.) /)[0], 150); k.d = short(k.d, 60); }
const cli = [];
{
  let cur = null;
  for (const l of lines("xcywm/compositor/docs/cli.md")) {
    const m = l.match(/^#{3,5} `(xcywm msg [^`]+)`$/);
    if (m) { cur = { c: m[1], w: "" }; cli.push(cur); } else if (cur && !cur.w && l.trim() && !/^[*`#<|-]/.test(l)) cur.w = short(md(l).replace(/`/g, ""), 120);
  }
}

// ---- the installer, the lab, the owners, the image, the templates ----
const model = read("tools/crates/oxcy-install/src/screens/model.rs");
const steps = [...model.slice(model.indexOf("const STEPS")).split("];")[0].matchAll(/^\s+\("([^"]+)", "([^"]+)", Kind::(\w+), &\[(.*)\]\),$/gm)].map((m) => ({ k: m[1], t: m[2], kind: m[3], w: strs(m[4]).filter(ok).join(" ") }));
const matrix = [...read("tools/crates/oxcy-qa/src/lab/matrix.rs").matchAll(/Row \{\s*name: "([^"]+)",\s*(?:desktop: "[^"]+",\s*)?fs: "([^"]+)",\s*bootloader: "([^"]+)",\s*efi: (\w+),\s*luks: (\w+)/g)].map((m) => ({ n: m[1], fs: m[2], boot: m[3], efi: m[4] === "true", luks: m[5] === "true" }));
const lab = tables("docs/xcyos/LAB.md").filter((t) => t.head.length >= 3 && t.rows.length).slice(0, 8);
const owners = [...read("OWNERS.toml").matchAll(/^\[(\w+)\]\nowner = "([^"]+)"[^\S\n]*(?:# *(.*))?\n(?:readers = \[([^\]]*)\].*\n?)?(?:note = "([^"]*)")?/gm)].map((m) => ({ c: m[1].replace(/_/g, " "), o: m[2], w: m[3] || m[5] || "", r: strs(m[4] ?? "") }));
const image = [];
for (const l of lines("installation/mklive/packages.xcywm.txt")) {
  const g = l.match(/^# --- (.+?) -*$/), p = l.match(/^([\w.+-]+)\s*(?:#\s*(.*))?$/);
  if (g) image.push({ g: g[1].replace(/\s*\((?:OXCY OVERLAY|VOID)[^)]*\)?\s*$/, "").replace(/\s*\($/, ""), p: [] }); else if (p && image.length) image.at(-1).p.push({ n: p[1], w: (p[2] ?? "").replace(/^overlay; ?/, ""), own: /^overlay/.test(p[2] ?? "") });
}
const templates = PATHS.filter((p) => /^system\/srcpkgs\/[^/]+\/template$/.test(p)).map((p) => {
  const t = read(p), v = (k) => t.match(new RegExp(`^${k}=(?:"([^"]*)"|(\\S+))`, "m"))?.slice(1).find((x) => x != null) ?? "";
  return { n: v("pkgname"), v: v("version"), r: +v("revision"), l: v("license"), w: v("short_desc").replace("${version}", v("version")), pin: v("_commit").slice(0, 7), p };
}).filter((t) => t.n);
const numbers = tables("docs/xcyos/NUMBERS.md");
const changelog = tables("release/README.md");

// The base kernel tree is credited by name where its links are (the kernel page, the lineage); in the
// lists below it is just the base.
const plain = (v) => typeof v === "string" ? v.replace(/the CachyOS (tree|patch layer|base layer|base)/g, "the base $1").replace(/CachyOS pre-patched/g, "Pre-patched").replace(/CachyOS kernel-patches/g, "the base's kernel-patches").replace(/sauce-carrying/g, "base-patch") : Array.isArray(v) ? v.map(plain) : v && typeof v === "object" ? Object.fromEntries(Object.entries(v).map(([k, x]) => [k, plain(x)])) : v;
const tests = (at) => PATHS.filter((p) => p.startsWith(at) && p.endsWith(".rs")).reduce((n, p) => n + (read(p).match(/^\s*#\[(?:tokio::)?test\]/gm)?.length ?? 0), 0);
const facts = {
  sha: commits[0].sha, date: commits[0].date.slice(0, 10), history: commits.length,
  tree: { files: files.length, lines: total, rust: rust.reduce((a, f) => a + f.n, 0), rustFiles: rust.length, bytes: files.reduce((a, f) => a + f.size, 0), dirs, largest },
  tests: tests("tools/"), testsAll: tests(""),
  rustVersion: read("tools/rust-toolchain.toml").match(/channel = "([^"]+)"/)?.[1] ?? "",
  commits, commands: rows("commands", commands), gates: rows("gates", gates), crates: rows("crates", crates), adrs: rows("decisions", plain(adrs)), adrCount: adrs.length,
  policy: rows("kernel policy", plain(policy.filter((p) => p.items.length))), patches: rows("patches", plain(patches)), lock: rows("lock", lock),
  sysctl: rows("sysctl", sysctl("sysctl-99-xcyos.conf")), defaults: rows("defaults", plain(defaults)), services: rows("services", services),
  bindings: rows("bindings", bindings), shell: rows("shell tables", shell), config: rows("options", config.filter((s) => s.keys.length)), cli: rows("cli", cli),
  steps: rows("install steps", steps), matrix: rows("matrix", matrix), lab: rows("lab tables", lab), owners: rows("owners", owners),
  image: rows("image packages", image.filter((g) => g.p.length)), templates: rows("templates", templates), numbers: rows("numbers", numbers), release: rows("release tables", changelog),
};
writeFileSync("lib/data/facts.json", JSON.stringify(facts, null, 1) + "\n");
console.log(`facts.json: ${JSON.stringify(facts).length} B at ${facts.sha.slice(0, 7)}: ` + Object.entries(facts).filter(([, v]) => Array.isArray(v)).map(([k, v]) => `${v.length} ${k}`).join(", ") + `; ${dropped} rows of retired parts left out`);
