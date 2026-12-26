// Runs before a build, so a deploy always shows the repository as it stands: clones xcyOS's main,
// reads the explorer's index, the comparison and the facts out of it, and writes down what the
// releases hold (lib/data/live.json, what a page shows until its own fetch of /api/live answers).
// Every generated file is committed. When GitHub cannot be reached the build goes on with those, and
// says so; XCYOS_SYNC=0 skips the step, XCYOS_DIR points it at a local checkout. The repository is read under
// the names it has (lib/data/names.json says which); scripts/brand.mjs then gives the files the names the site shows.
import { spawnSync } from "node:child_process";
import { existsSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { BRAND, SOURCE, brand, names } from "../lib/brand.mjs";
import former from "../lib/data/former.json" with { type: "json" };
import { KEYS } from "../lib/names.mjs";
import { readLive } from "../lib/live/read.mjs";
import { namesOf } from "./git.mjs";
import { texts } from "./licences.mjs";
import { collect } from "./wiki/collect.mjs";
import { newest } from "../lib/shown.mjs";

const URL = `${SOURCE}.git`, DIR = ".cache/xcyos", EXPLORER = "public/explorer", DIFFS = "public/diffs", LICENCES = "public/licenses";
const run = (cmd, args, env) => {
  const r = spawnSync(cmd, args, { stdio: ["ignore", "inherit", "inherit"], env: { ...process.env, GIT_TERMINAL_PROMPT: "0", ...env } });
  if (r.status !== 0) throw new Error(`${cmd} ${args[0]} ended with ${r.status ?? r.signal}`);
};

/** whether a visitor can open the repository: GitHub is asked without a login. Any other answer than yes or no
    leaves what was known */
async function isOpen() {
  if (process.env.XCYOS_OPEN) return process.env.XCYOS_OPEN === "1";
  try { const { status } = await fetch(SOURCE, { method: "HEAD", signal: AbortSignal.timeout(12_000) }); return status === 200 ? true : status === 404 ? false : names.open; } catch { return names.open; }
}

/** true when the generated files now describe the live repository */
export async function sync() {
  if (process.env.XCYOS_SYNC === "0") { console.log("sync: skipped, the committed snapshot is used"); return false; }
  const node = process.execPath, local = process.env.XCYOS_DIR;
  let ok = true;
  const before = new Map([...readdirSync(EXPLORER).map((f) => `${EXPLORER}/${f}`), "lib/data/facts.json", "lib/data/compare-full.json", "lib/data/names.json", "content/wiki/repo.json", ...readdirSync(LICENCES).map((f) => `${LICENCES}/${f}`), ...(existsSync(DIFFS) ? readdirSync(DIFFS).map((f) => `${DIFFS}/${f}`) : [])].map((f) => [f, readFileSync(f)]));
  try {
    if (!local) {
      if (existsSync(DIR)) { run("git", ["-C", DIR, "fetch", "--quiet", "origin", "main"]); } else run("git", ["clone", "--quiet", "--single-branch", "--branch", "main", "--no-checkout", URL, DIR]);
    }
    const dir = local || DIR, ref = local ? "HEAD" : "origin/main";
    // the scripts below read it, and so does the rest of this build
    const has = namesOf(dir, ref), other = has ? KEYS.filter((k) => k !== "packages" && has[k] !== BRAND[k]) : [];
    // before brand.json was there the tree had the first set of names, which is the site's until its first rename
    names.was = has ? (other.length ? Object.fromEntries(KEYS.map((k) => [k, has[k]])) : null) : former[0] ?? null;
    if (names.was) console.warn(`sync: the repository goes by other names (${names.was.system} there, ${BRAND.system} here): the site shows its own. Run npm run rename with that brand.json to follow it`);
    names.open = await isOpen();
    writeFileSync("lib/data/names.json", JSON.stringify(names, null, 1) + "\n");
    run(node, ["scripts/snapshot.mjs", ref], { XCYOS_REPOS: `xcyOS=${dir}` });
    run(node, ["scripts/compare.mjs", ref], { XCYOS_REPOS: `xcyOS=${dir}` });
    run(node, ["scripts/facts.mjs", dir, ref]);
    run(node, ["scripts/brand.mjs"]);
    run(node, ["scripts/diffs.mjs", dir]);
    texts(dir, ref);
    collect(dir, ref);
  } catch (e) {
    ok = false;
    console.warn(`sync: ${e.message}; the committed snapshot is used`);
    // a half-written set must not ship: everything is put back as it was
    for (const f of readdirSync(EXPLORER)) if (!before.has(`${EXPLORER}/${f}`)) rmSync(`${EXPLORER}/${f}`);
    mkdirSync(DIFFS, { recursive: true });
    for (const [f, text] of before) writeFileSync(f, text);
    Object.assign(names, JSON.parse(readFileSync("lib/data/names.json", "utf8")));
  }
  try {
    const last = JSON.parse(readFileSync("lib/data/live.json", "utf8")).testing;
    // a tree that is not open answers nobody: its commits come from the clone. The packages are asked for either way
    const all = JSON.parse(readFileSync("lib/data/facts.json", "utf8")).commits;
    const now = await readLive(names.open ? undefined : all.slice(0, Math.min(20, newest(all.length))).map(({ sha, date, subject }) => ({ sha, date, subject })));
    // before the first publish the pages show the last build, whose files carry no address
    const testing = now.testing ?? { ...last, packages: last.packages.map((p) => ({ ...p, file: brand(p.file) })), sources: last.sources.map((s) => ({ ...s, file: s.shown })) };
    names.published = !!now.testing;
    writeFileSync("lib/data/live.json", JSON.stringify({ ...now, testing }, null, 1) + "\n");
    writeFileSync("lib/data/names.json", JSON.stringify(names, null, 1) + "\n");
    console.log(`sync: ${names.published ? `testing holds ${testing.packages.length} packages` : "nothing published yet, the last build is shown"}`);
  } catch (e) { ok = false; console.warn(`sync: releases not read (${e.message}); the committed lib/data/live.json is used`); }
  if (!local && process.env.VERCEL) rmSync(DIR, { recursive: true, force: true });
  return ok;
}

if (import.meta.filename === process.argv[1]) await sync();
