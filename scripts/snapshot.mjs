// Mirrors the xcyOS repository, or the part of it that is shown, into OUT/repo.json for the source
// explorer on the page.
//   node scripts/snapshot.mjs [ref]
// XCYOS_REPOS names local checkouts to mirror, as "name=path,name=path" (default: xcyOS=../xcyOS);
// ref defaults to origin/main, so fetch there first. With more than one repository each becomes a folder
// at the top of the tree.
// For every file it records size, line count and the first PREVIEW lines of text files.
// repo.json is the index (tree, sizes, line counts, the commits, one README preview); the other previews
// go into repo-<n>.<hash>.json chunks of about CHUNK bytes, in path order, which the page fetches on demand.
// Lines that hold local machine paths are redacted; emails, addresses and key material are masked.
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { namesOf, readTree, refused } from "./git.mjs";
import { BRAND, brand, names } from "../lib/brand.mjs";
import { shownPath } from "../lib/shown.mjs";
import { clean as cleaned, mask } from "../lib/mask.mjs";

const REF = process.argv[2] || "origin/main";
const OUT = process.env.OUT || "public/explorer";
const OWNER = "xcyOS";
const PREVIEW = 60, MAXCOL = 160, CHUNK = 110_000;
const REPOS = (process.env.XCYOS_REPOS || "xcyOS=../xcyOS").split(",").map((s) => s.split("="));

// Optional wording rules for display, kept out of this repository: a JSON array of
// [pattern, flags, replacement] in snapshot.rules.json (git-ignored). Without it nothing is reworded.
const RENAME = existsSync("snapshot.rules.json")
  ? JSON.parse(readFileSync("snapshot.rules.json", "utf8")).map(([re, flags, to]) => [new RegExp(re, flags), to])
  : [];
const rename = (l) => RENAME.reduce((t, [re, to]) => t.replace(re, to), l);
// A file whose preview carries a name that the system's brand.json refuses keeps its tree entry and
// size but not its text, and the run fails if any such name is left anywhere in the output.
const WITHHELD = names.open ? "(not previewed here: open the file on GitHub)" : "(not previewed here)";
const clean = (l) => rename(cleaned(l));

const many = REPOS.length > 1;
const repos = [], files = [];
let withheld = 0;
/** @type {((text: string) => string)[]} */
const checks = [];
for (const [name, dir] of REPOS) {
  const git = (...a) => execFileSync("git", ["-C", dir, ...a], { maxBuffer: 1 << 28 });
  const [sha, date, subject] = git("log", "-1", "--format=%H%x00%cs%x00%s", REF).toString().trim().split("\0");
  const commits = +git("rev-list", "--count", REF).toString().trim();
  const found = refused(namesOf(dir, REF));
  checks.push(found);
  let n = 0;
  for (const { path: src, mode, size, body: buf } of readTree(dir, REF)) {
    const path = many ? `${name}/${src}` : src;
    n++;
    if (mode === "120000") { files.push([path, 0, 0, "→ " + buf.toString().trim(), 1]); continue; }
    const text = !buf.subarray(0, 8000).includes(0);
    let lines = 0, preview = null;
    if (text) {
      const s = buf.toString("utf8");
      const all = s.split("\n"); lines = s.endsWith("\n") ? all.length - 1 : all.length;
      preview = all.slice(0, PREVIEW).map((l) => { l = clean(l); return l.length > MAXCOL ? l.slice(0, MAXCOL) + "…" : l; }).join("\n");
      if (found(preview)) { preview = WITHHELD; withheld++; }
    }
    files.push([path, size, lines, preview, 0]);
  }
  repos.push({ name: many ? `${OWNER}/${name}` : BRAND.repository, root: many ? name : "", sha, date, subject: found(subject) ? "(subject not shown)" : mask(subject), commits, files: n });
}
files.sort((a, b) => (a[0] < b[0] ? -1 : a[0] > b[0] ? 1 : 0));
// what the facts count is the whole tree; what a visitor can fetch is only what is shown (lib/shown.mjs)
mkdirSync(".cache", { recursive: true });
writeFileSync(".cache/files.json", JSON.stringify(files.map(([path, size, lines]) => [path, size, lines])));
const told = files.filter(([path]) => shownPath(brand(path)));
files.length = 0; files.push(...told);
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
for (const [name, body] of [["repo.json", index], ...chunks.map((c) => [c, readFileSync(`${OUT}/${c}`, "utf8")])]) {
  const left = checks.map((found) => found(body)).find(Boolean);
  if (left) { console.error(`snapshot: ${name} still names "${left}"`); process.exit(1); }
}
writeFileSync(`${OUT}/repo.json`, index);
console.log(`repo.json: ${files.length} of ${repos.reduce((n, r) => n + r.files, 0)} files from ${repos.map((r) => `${r.name}@${r.sha.slice(0, 7)}`).join(", ")} (${date}), index ${index.length} B, ${chunks.length} preview chunks, ${withheld} previews withheld`);
