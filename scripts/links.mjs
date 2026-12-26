// Every link of the running site leads somewhere: an internal one to a page and an anchor that exist, one
// into the repository to a path of the tree or a commit of its history, and none to a release before one is out.
// While the repository is not open no link leads into it, and nothing a visitor can fetch is about a file, a
// document or a decision that lib/shown.mjs leaves out.
//   npm run links -- http://localhost:3000
// It reads the clone the sync left in .cache/xcyos (or XCYOS_DIR) and lists the addresses outside, which it does not open.
import { execFileSync } from "node:child_process";
import { BRAND, names } from "../lib/brand.mjs";
import { newest, since, shownDecision, shownDoc, shownPath } from "../lib/shown.mjs";
import { DOCS } from "./wiki/docs.mjs";

const BASE = process.argv[2] ?? "http://localhost:3000", OWN = new RegExp(`^https://github\\.com/${BRAND.repository.split("/")[0]}/([^/#?]+)(/[^#?]*)?`);
const PACKAGES = BRAND.packages.split("/")[4], ALWAYS_OPEN = ["apps", "infra", "kernel"];
const git = (...a) => execFileSync("git", ["-C", process.env.XCYOS_DIR || ".cache/xcyos", ...a], { encoding: "utf8", maxBuffer: 1 << 30 }).split("\n");
const tree = new Set(git("ls-tree", "-r", "-t", "--name-only", "origin/main")), commits = new Set(git("rev-list", "origin/main"));
const short = new Set([...commits].map((c) => c.slice(0, 12)));
const page = async (p) => { const r = await fetch(BASE + p); return r.ok ? r.text() : null; };

const listed = [...(await page("/sitemap.xml")).matchAll(/<loc>([^<]+)/g)].map((m) => new URL(m[1]).pathname);
const html = new Map();
await Promise.all([...new Set([...listed, ...["all", "categories", "recent", "statistics", "random", "search"].map((s) => `/wiki/${s}`)])].map(async (p) => { const t = await page(p); if (t) html.set(p, t); }));
const ids = new Map([...html].map(([p, t]) => [p, new Set([...t.matchAll(/ id="([^"]+)"/g)].map((m) => m[1]))]));

/** what is wrong with a link into our own repositories @param {string} repo @param {string} rest */
function own(repo, rest) {
  if (repo === PACKAGES) return !/^\/releases\/./.test(rest) || names.published ? "" : "nothing is published yet";
  if (ALWAYS_OPEN.includes(repo)) return "";
  if (!names.open) return "the repository is not open, so this is a dead end for a visitor";
  if (repo === BRAND.site_repository.split("/")[1]) return "";
  if (repo !== BRAND.repository.split("/")[1]) return "another repository";
  const [, kind = "", ...more] = decodeURIComponent(rest).split("/"), at = more.join("/").replace(/\/$/, "");
  if (["blob", "tree", "edit"].includes(kind)) { const [ref, ...path] = more, p = path.join("/").replace(/\/$/, ""); return (ref === "main" || commits.has(ref)) && (!p || tree.has(p)) ? "" : "no such path"; }
  if (kind === "commit") return commits.has(at) || short.has(at) ? "" : "no such commit";
  return ["", "commits"].includes(kind) ? "" : "unknown kind of link";
}

const bad = new Set(), outside = new Set();
let links = 0, ours = 0;
for (const [p, t] of html) {
  for (const [, raw] of t.matchAll(/<a [^>]*href="([^"]+)"/g)) {
    links++;
    const href = raw.replace(/&amp;/g, "&"), repo = OWN.exec(href);
    if (repo) { ours++; const why = own(repo[1], repo[2] ?? ""); if (why) bad.add(`${p}: ${href}: ${why}`); continue; }
    if (!/^[#/]/.test(href)) { outside.add(href); continue; }
    const u = new URL(href, BASE + p), id = decodeURIComponent(u.hash.slice(1));
    if (/^\/(explorer|api|diffs)/.test(u.pathname)) continue;
    if (!html.has(u.pathname)) { const r = await fetch(BASE + u.pathname, { redirect: "manual" }); if (r.ok || (r.status < 400 && !/^\/wiki\//.test(u.pathname))) continue; bad.add(`${p}: ${href}: no such page`); } else if (id && id !== "top" && !ids.get(u.pathname).has(id)) bad.add(`${p}: ${href}: no such anchor`);
  }
}
if (!names.open) {
  const get = async (p) => (await fetch(BASE + p)).text(), all = git("log", "--format=%H", "origin/main").filter(Boolean), shown = git("log", "--format=%H", since("origin/main")).filter(Boolean), told = new Set(shown.slice(0, newest(shown.length)));
  for (const [path] of JSON.parse(await get("/explorer/repo.json")).files) if (!shownPath(path)) bad.add(`/explorer/repo.json tells of ${path}`);
  const chunks = JSON.parse(await get("/explorer/repo.json")).chunks;
  for (const c of chunks) for (const path of Object.keys(JSON.parse(await get(`/explorer/${c}`)))) if (!shownPath(path)) bad.add(`/explorer/${c} holds ${path}`);
  for (const sha of all) {
    const r = await fetch(`${BASE}/diffs/${sha}.diff`);
    if (r.ok !== told.has(sha)) bad.add(`/diffs/${sha}.diff is ${r.ok ? "there, and should not be" : "missing"}`);
    if (r.ok) for (const [, path] of (await r.text()).matchAll(/^diff --git .* b\/(.*)$/gm)) if (!shownPath(path)) bad.add(`/diffs/${sha}.diff holds ${path}`);
    if (!told.has(sha)) for (const [p, t] of html) if (t.includes(sha)) bad.add(`${p} names the commit ${sha.slice(0, 7)}`);
  }
  for (const [slug] of DOCS) if (!shownDoc(slug) && (html.has(`/wiki/${slug}`) || (await fetch(`${BASE}/wikidata/src/${slug}.md`)).ok)) bad.add(`the wiki tells of ${slug}`);
  for (const p of html.keys()) { const id = /^\/wiki\/(shell-)?(adr-\w+)$/.exec(p); if (id && !shownDecision(`${id[1] ? "Shell " : ""}${id[2].toUpperCase()}`)) bad.add(`${p} is a decision that is left out`); }
}
if (process.env.OUTSIDE) console.log([...outside].sort().join("\n"));
if (bad.size) { console.error(`links: ${bad.size} lead nowhere\n${[...bad].join("\n")}`); process.exit(1); }
console.log(`links: ${html.size} pages, ${links} links, ${ours} into our repositories, ${outside.size} addresses outside; every one leads somewhere`);
