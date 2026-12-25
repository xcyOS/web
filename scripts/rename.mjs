// Gives the site another name: npm run rename -- /path/to/brand.json
//   --dry   changes nothing, and says what would be done
//   --json  one JSON object on stdout: ok, error, files, moved, todo (call the script with node: npm prints lines of its own)
// The file has the keys of brand.json in the system's repository; keys this site does not know are ignored. Every tracked
// text and every path that carries a name of today is rewritten in one pass (lib/names.mjs), the names of today go to
// lib/data/former.json, which keeps the history readable, the old addresses alive (next.config.ts) and the old names out
// (scripts/check-old-names). Nothing is fetched and nothing is committed. It exits with 1, and has changed nothing, when
// the checkout is not clean, the set is not complete, or a new name already means something here.
import { execFileSync } from "node:child_process";
import { existsSync, mkdirSync, readFileSync, readdirSync, renameSync, rmdirSync, writeFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { KEYS, WORDS, halves, renamer, wrong } from "../lib/names.mjs";

const args = process.argv.slice(2), dry = args.includes("--dry"), json = args.includes("--json"), file = args.find((a) => !a.startsWith("--"));
const from = resolve(import.meta.dirname, "..");
const say = (/** @type {{ ok: boolean, error: string, files: number, moved: number, todo: string[] }} */ r) => {
  if (json) console.log(JSON.stringify(r));
  else if (!r.ok) console.error(`rename: ${r.error}`);
  else console.log(`rename: ${r.files} files ${dry ? "would change" : "changed"}, ${r.moved} ${dry ? "would move" : "moved"}\n\nLeft to do:\n${r.todo.map((t) => `- ${t}`).join("\n")}`);
  process.exit(r.ok ? 0 : 1);
};
const stop = (/** @type {string} */ error) => say({ ok: false, error, files: 0, moved: 0, todo: [] });

const OWN = "lib/data/brand.json", FORMER = "lib/data/former.json", NAMES = "lib/data/names.json";
/** files that keep what they say: the two sets themselves, the rules for the time before them, and what is only true of one name */
const KEEP = new Set([OWN, FORMER, NAMES, "lib/brand.mjs", "lib/data/namesakes.json", "scripts/check-old-names", ".old-names-allow"]);
/** made from the repository by the sync; they are renamed so that a build without it is right too, but whatever word they hold is nobody's here */
const MADE = /^(public\/(explorer|diffs)\/|content\/wiki\/repo\.json$|lib\/data\/(facts|live|compare-full)\.json$)/;

if (!file) stop("give the file with the new names: npm run rename -- /path/to/brand.json");
let given;
try { given = JSON.parse(readFileSync(resolve(process.env.INIT_CWD ?? ".", file), "utf8")); } catch (e) { stop(`${file} could not be read: ${e.message}`); }
process.chdir(from);
const git = (/** @type {string[]} */ ...a) => execFileSync("git", a, { encoding: "utf8", maxBuffer: 1 << 28 });
const fault = wrong(given);
if (fault) stop(`${file}: ${fault}`);
const now = JSON.parse(readFileSync(OWN, "utf8")), next = Object.fromEntries(KEYS.map((k) => [k, given[k]]));
const changed = KEYS.filter((k) => now[k] !== next[k]);
if (!changed.length) say({ ok: true, error: "", files: 0, moved: 0, todo: [] });
if (git("status", "--porcelain").trim()) stop("the checkout has changes that are not committed; commit or stash them first");

const paths = git("ls-files", "-z").split("\0").filter((p) => p && existsSync(p)), named = renamer(now, next);
// ---- a new name must not already mean something here ----
const fresh = new Set(changed.filter((k) => k === "system" || WORDS.includes(k)).map((k) => next[k])), old = new Set(WORDS.map((k) => now[k]).concat(now.system));
const clash = new RegExp(`(?<![A-Za-z0-9])(?:${[...fresh].filter((w) => !old.has(w)).join("|") || "(?!)"})(?![A-Za-z0-9])`), met = [], said = new Set();
/** @type {[path: string, to: string, text: string | null][]} */
const plan = [];
for (const path of paths) {
  const to = KEEP.has(path) ? path : named(path), body = readFileSync(path);
  let text = null;
  if (!KEEP.has(path) && !body.subarray(0, 8000).includes(0)) {
    const s = body.toString("utf8");
    const at = clash.exec(s);
    if (at && MADE.test(path)) said.add(at[0]);
    else if (at) met.push(`${at[0]} in ${path}:${s.slice(0, at.index).split("\n").length}`);
    // the lock file is full of checksums, which are letters too; only the name of this package is a name
    const t = path === "package-lock.json" ? s.replace(/^( {2,6}"name": ")([^"]+)/gm, (m, a, b) => (b === JSON.parse(s).name ? a + named(b) : m)) : named(s);
    if (t !== s) text = t;
  }
  if (to !== path || text !== null) plan.push([path, to, text]);
}
if (met.length) stop(`a new name is already a word of this site, so it could not be told from it later: ${met.slice(0, 6).join(", ")}${met.length > 6 ? ` and ${met.length - 6} more files` : ""}`);
const taken = new Set(paths.map((p) => (KEEP.has(p) ? p : named(p))));
if (taken.size !== paths.length) stop("two files would get the same path; one of the new names is a page or a file already");
// ---- nothing of today may be left: a spelling the words do not know would stay behind in silence ----
const loose = new RegExp(changed.filter((k) => k === "system" || WORDS.includes(k)).map((k) => now[k]).filter((w) => w.length > 3 && !Object.values(next).some((n) => n.toLowerCase().includes(w.toLowerCase()))).join("|") || "(?!)", "i"), left = [];
for (const [path, , text] of plan) if (text !== null && path !== "package-lock.json" && !MADE.test(path)) for (const [i, line] of text.split("\n").entries()) if (loose.test(line)) left.push(`${path}:${i + 1}: ${line.trim().slice(0, 80)}`);
if (left.length) stop(`${left.length} lines spell an old name in a way this script does not know: ${left.slice(0, 5).join(" | ")}`);

const words = changed.some((k) => k === "system" || k === "tagline" || k === "look" || WORDS.includes(k));
const todo = [
  ...(changed.includes("system") ? ["lib/ascii.ts holds the hand-drawn letters of the sign in the footer: draw the new name"] : []),
  `npm run build, and look at the front page, /desktop, /install, /boot and /kernel: a longer name can break a drawing made of characters`,
  ...(words ? ["take the pictures that carry the name again: public/og.jpg and .github/readme/*.webp, and with a running build npm run stills -- URL"] : []),
  ...(halves(now.system)[0] !== halves(next.system)[0] || now.tool !== next.tool ? ["app/icon.svg is the drawn letter of the old name: draw the new one"] : []),
  ...(changed.includes("system") ? [`look up who else is called ${next.system} and write it to lib/data/namesakes.json, which /legal shows`] : []),
  ...(changed.includes("domain") ? [`add ${next.domain} to the Vercel project and let ${now.domain} redirect to it`] : []),
  ...(changed.includes("repository") || changed.includes("site_repository") ? [`rename the repositories on GitHub (${next.repository}, ${next.site_repository}), then reconnect the site's in Vercel and git remote set-url here`] : []),
  ...(changed.includes("packages") ? ["the packages' address changed: installed systems need it before the old one goes away"] : []),
  ...(said.size ? [`${[...said].join(", ")} already ${said.size > 1 ? "stand" : "stands"} in the system's own files with another meaning: renaming back would take those places along until the next npm run sync`] : []),
  "once the system's repository has the new names, npm run sync, then commit",
];
if (!dry) {
  // the texts first, then the moves; if one fails, git has everything that was here
  try {
    for (const [path, to, text] of plan) {
      if (text !== null) writeFileSync(path, text);
      if (to !== path) { mkdirSync(dirname(to), { recursive: true }); renameSync(path, to); for (let d = dirname(path); d !== "." && existsSync(d) && !readdirSync(d).length; d = dirname(d)) rmdirSync(d); }
    }
    const former = JSON.parse(readFileSync(FORMER, "utf8")).filter((/** @type {any} */ f) => KEYS.some((k) => f[k] !== next[k]));
    writeFileSync(FORMER, JSON.stringify([...former, now], null, 1) + "\n");
    writeFileSync(OWN, JSON.stringify(next, null, 1) + "\n");
    // the preview files of the explorer are named after what is in them
    execFileSync(process.execPath, ["scripts/brand.mjs"], { stdio: ["ignore", "ignore", "pipe"] });
  } catch (e) {
    git("reset", "--hard", "--quiet"); git("clean", "-fdq", "--", ...new Set(plan.map(([, to]) => to.split("/")[0]).filter((d) => existsSync(d))));
    stop(`stopped and put everything back: ${e.stderr?.toString().trim() || e.message}`);
  }
}
say({ ok: true, error: "", files: plan.filter(([, , t]) => t !== null).length + 2, moved: plan.filter(([a, b]) => a !== b).length, todo });
