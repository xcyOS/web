// Mirrors the public xcyOS tree into OUT/repo.json for the source explorer on the page.
//   XCYOS_REPO=/path/to/checkout node snapshot.mjs [ref]
// XCYOS_REPO is a local checkout of the repository to mirror (default ../xcyOS-infra); ref defaults
// to origin/main, so fetch there first. When that tree carries an export.list (the allow-list that
// defines the public export), only the files it names are mirrored, under their public paths, and
// neither commit ids nor the commit log are recorded. A tree without one is public as a whole.
// For every file it records size, line count and the first PREVIEW lines of text files.
// repo.json is the index (tree, sizes, line counts, the log, the README preview); the other previews go
// into repo-<n>.<hash>.json chunks of about CHUNK bytes, in path order, which the page fetches on demand.
// Lines that hold local machine paths are redacted; emails, addresses and key material are masked.
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { existsSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";

const REF = process.argv[2] || "origin/main";
const PREVIEW = 60, MAXCOL = 160, CHUNK = 110_000, INLINE = new Set(["README.md"]);
const REPO = process.env.XCYOS_REPO || "../xcyOS-infra";
const OUT = process.env.OUT || ".";
const git = (...a) => execFileSync("git", ["-C", REPO, ...a], { maxBuffer: 1 << 28 });
const tracked = (p) => { try { return git("cat-file", "-p", `${REF}:${p}`).toString(); } catch { return null; } };
// export.list: "public <file or dir/>" and "as <source> <public path>"; other kinds are written at export time
const allow = (() => {
  const list = tracked("export.list");
  if (list == null) return null;
  const dirs = [], files = new Map();
  for (const l of list.split("\n")) {
    const [kind, a, b] = l.trim().split(/\s+/);
    if (kind === "public") a.endsWith("/") ? dirs.push(a) : files.set(a, a);
    else if (kind === "as") files.set(a, b);
  }
  return (p) => files.get(p) ?? (dirs.some((d) => p.startsWith(d)) ? p : null);
})();
const sha = allow ? "" : git("rev-parse", REF).toString().trim();
const [date, subject] = git("log", "-1", "--format=%cs%x00%s", REF).toString().trim().split("\0").map((x, i) => (i && allow ? "" : x));
// In a tree without an allow-list: paths kept off the explorer (research notes, internal docs, a site folder).
const HIDE = /^(analysis|docs|site)\//;
const REDACT = /[A-Za-z]:[\\/]Users[\\/]|id_ed25519|\/home\/[a-z]+\//;
// Masked in place: email addresses, routable IPv4 addresses, credential-shaped tokens and key material.
const MASKS = [
  [/[A-Za-z0-9._%+-]+@[A-Za-z0-9-]+(\.[A-Za-z0-9-]+)*\.[A-Za-z]{2,}/g, "[email hidden]"],
  [/\b(?!(?:127|0|255)\.)(?:\d{1,3}\.){3}\d{1,3}\b/g, "x.x.x.x"],
  [/\b(?:ghp_|gho_|github_pat_|glpat-|xox[abp]-|AKIA|sk-)[A-Za-z0-9_-]{8,}/g, "[token hidden]"],
  [/\b(?:ssh-(?:ed25519|rsa|dss)|ecdsa-sha2-\S+) AAAA\S+/g, "[public key hidden]"],
  [/((?:password|passwd|secret|token|api[_-]?key)\s*[:=]\s*)\S+/gi, "$1[hidden]"],
];
// Optional wording rules for display, kept out of this repository: a JSON array of
// [pattern, flags, replacement] in snapshot.rules.json (git-ignored). Without it nothing is reworded.
const RENAME = existsSync("snapshot.rules.json")
  ? JSON.parse(readFileSync("snapshot.rules.json", "utf8")).map(([re, flags, to]) => [new RegExp(re, flags), to])
  : (console.warn("snapshot.rules.json not found: previews and commit subjects are not reworded"), []);
const rename = (l) => RENAME.reduce((t, [re, to]) => t.replace(re, to), l);
// Layout-tree entries for folders the explorer hides, with everything nested under them.
const TREE = /^((?:[│ ] {3})*)(?:├── |└── )(\S+)/;
const dropHidden = (lines) => {
  let skip = -1;
  return lines.filter((l) => {
    const m = TREE.exec(l);
    if (!m) { if (skip >= 0 && /^[│ ]/.test(l) && l.trim() !== "" && !l.startsWith("```")) return false; skip = -1; return true; }
    const depth = m[1].length / 4;
    if (skip >= 0 && depth > skip) return false;
    skip = -1;
    if (/^(analysis|docs)\/$/.test(m[2])) { skip = depth; return false; }
    return true;
  });
};
const SECRETLINE = /BEGIN [A-Z ]*PRIVATE KEY|^untrusted comment:|^RW[A-Za-z0-9+/]{40,}/;
const mask = (l) => rename(MASKS.reduce((t, [re, to]) => t.replace(re, to), l));
const clean = (l) => (REDACT.test(l) ? "[redacted: local machine path]" : SECRETLINE.test(l) ? "[redacted: key material]" : mask(l));
const log = allow ? [] : git("log", "--format=%h%x00%cs%x00%s", REF).toString().trim().split("\n").map((l) => l.split("\0").map((x, i) => (i === 2 ? mask(x) : x)));

const files = [];
for (const row of git("ls-tree", "--full-tree", "-r", "-l", "-z", REF).toString().split("\0")) {
  if (!row) continue;
  const [meta, src] = row.split("\t");
  const [mode, type, obj, size] = meta.split(/\s+/);
  const path = allow ? allow(src) : HIDE.test(src) ? null : src;
  if (type !== "blob" || path == null) continue;
  if (mode === "120000") { files.push([path, 0, 0, "→ " + git("cat-file", "-p", obj).toString().trim(), 1]); continue; }
  const buf = git("cat-file", "-p", obj);
  const text = !buf.subarray(0, 8000).includes(0);
  let lines = 0, preview = null;
  if (text) {
    const s = buf.toString("utf8");
    const all = s.split("\n"); lines = s.endsWith("\n") ? all.length - 1 : all.length;
    preview = (allow ? all : dropHidden(all)).slice(0, PREVIEW).map((l) => { l = clean(l); return l.length > MAXCOL ? l.slice(0, MAXCOL) + "…" : l; }).join("\n");
  }
  files.push([path, +size, lines, preview, 0]);
}
// previews move out of the index: [path, size, lines, chunk number, 2] points at chunks[n], which maps path → preview
files.sort((a, b) => (a[0] < b[0] ? -1 : a[0] > b[0] ? 1 : 0));
for (const f of readdirSync(OUT)) if (/^repo-\d+\.[0-9a-f]+\.json$/.test(f)) rmSync(`${OUT}/${f}`);
const chunks = [];
let cur = {}, bytes = 0;
const flush = () => {
  if (!bytes) return;
  const body = JSON.stringify(cur), name = `repo-${chunks.length}.${createHash("sha256").update(body).digest("hex").slice(0, 10)}.json`;
  writeFileSync(`${OUT}/${name}`, body); chunks.push(name); cur = {}; bytes = 0;
};
for (const f of files) {
  if (f[4] || f[3] == null || INLINE.has(f[0])) continue;
  cur[f[0]] = f[3]; bytes += f[3].length + f[0].length + 8;
  f[3] = chunks.length; f[4] = 2;
  if (bytes >= CHUNK) flush();
}
flush();
const index = JSON.stringify({ repo: process.env.XCYOS_NAME || "xcycx/xcyOS-infra", ref: "main", sha, date, subject: mask(subject), log, chunks, files });
writeFileSync(`${OUT}/repo.json`, index);
console.log(`repo.json: ${files.length} files${allow ? " from export.list" : " at " + sha.slice(0, 7)} (${date}), index ${index.length} B, ${chunks.length} preview chunks`);
