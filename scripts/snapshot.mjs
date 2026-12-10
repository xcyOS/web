// Mirrors the public xcyOS repositories into OUT/repo.json for the source explorer on the page.
//   node scripts/snapshot.mjs [ref]
// XCYOS_REPOS names local checkouts of the repositories to mirror, as "name=path,name=path"
// (default: xcyOS-infra=../xcyOS-infra,xcyOS-pkgs=../xcyOS-pkgs); ref defaults to origin/main, so
// fetch there first. With more than one repository each becomes a folder at the top of the tree.
// For every file it records size, line count and the first PREVIEW lines of text files.
// repo.json is the index (tree, sizes, line counts, the commits, one README preview); the other previews
// go into repo-<n>.<hash>.json chunks of about CHUNK bytes, in path order, which the page fetches on demand.
// Lines that hold local machine paths are redacted; emails, addresses and key material are masked.
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { existsSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";

const REF = process.argv[2] || "origin/main";
const OUT = process.env.OUT || "public/explorer";
const OWNER = "xcycx";
const PREVIEW = 60, MAXCOL = 160, CHUNK = 110_000;
const REPOS = (process.env.XCYOS_REPOS || "xcyOS-infra=../xcyOS-infra,xcyOS-pkgs=../xcyOS-pkgs").split(",").map((s) => s.split("="));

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
  : [];
const rename = (l) => RENAME.reduce((t, [re, to]) => t.replace(re, to), l);
const SECRETLINE = /BEGIN [A-Z ]*PRIVATE KEY|^untrusted comment:|^RW[A-Za-z0-9+/]{40,}/;
const mask = (l) => rename(MASKS.reduce((t, [re, to]) => t.replace(re, to), l));
const clean = (l) => (REDACT.test(l) ? "[redacted: local machine path]" : SECRETLINE.test(l) ? "[redacted: key material]" : mask(l));

const many = REPOS.length > 1;
const repos = [], files = [];
for (const [name, dir] of REPOS) {
  const git = (...a) => execFileSync("git", ["-C", dir, ...a], { maxBuffer: 1 << 28 });
  const [sha, date, subject] = git("log", "-1", "--format=%H%x00%cs%x00%s", REF).toString().trim().split("\0");
  const commits = +git("rev-list", "--count", REF).toString().trim();
  let n = 0;
  for (const row of git("ls-tree", "--full-tree", "-r", "-l", "-z", REF).toString().split("\0")) {
    if (!row) continue;
    const [meta, src] = row.split("\t");
    const [mode, type, obj, size] = meta.split(/\s+/);
    if (type !== "blob") continue;
    const path = many ? `${name}/${src}` : src;
    n++;
    if (mode === "120000") { files.push([path, 0, 0, "→ " + git("cat-file", "-p", obj).toString().trim(), 1]); continue; }
    const buf = git("cat-file", "-p", obj);
    const text = !buf.subarray(0, 8000).includes(0);
    let lines = 0, preview = null;
    if (text) {
      const s = buf.toString("utf8");
      const all = s.split("\n"); lines = s.endsWith("\n") ? all.length - 1 : all.length;
      preview = all.slice(0, PREVIEW).map((l) => { l = clean(l); return l.length > MAXCOL ? l.slice(0, MAXCOL) + "…" : l; }).join("\n");
    }
    files.push([path, +size, lines, preview, 0]);
  }
  repos.push({ name: `${OWNER}/${name}`, root: many ? name : "", sha, date, subject: mask(subject), commits, files: n });
}
files.sort((a, b) => (a[0] < b[0] ? -1 : a[0] > b[0] ? 1 : 0));
const readme = (many ? repos[0].root + "/" : "") + "README.md";

// previews move out of the index: [path, size, lines, chunk number, 2] points at chunks[n], which maps path → preview
for (const f of readdirSync(OUT)) if (/^repo-\d+\.[0-9a-f]+\.json$/.test(f)) rmSync(`${OUT}/${f}`);
const chunks = [];
let cur = {}, bytes = 0;
const flush = () => {
  if (!bytes) return;
  const body = JSON.stringify(cur), name = `repo-${chunks.length}.${createHash("sha256").update(body).digest("hex").slice(0, 10)}.json`;
  writeFileSync(`${OUT}/${name}`, body); chunks.push(name); cur = {}; bytes = 0;
};
for (const f of files) {
  if (f[4] || f[3] == null || f[0] === readme) continue;
  cur[f[0]] = f[3]; bytes += f[3].length + f[0].length + 8;
  f[3] = chunks.length; f[4] = 2;
  if (bytes >= CHUNK) flush();
}
flush();
const date = repos.map((r) => r.date).sort().pop();
const index = JSON.stringify({ repos, ref: "main", date, readme, chunks, files });
writeFileSync(`${OUT}/repo.json`, index);
console.log(`repo.json: ${files.length} files from ${repos.map((r) => `${r.name}@${r.sha.slice(0, 7)}`).join(", ")} (${date}), index ${index.length} B, ${chunks.length} preview chunks`);
