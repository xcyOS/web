// Production build: the repository is read first (scripts/sync.mjs), then the site is built with a
// hash-based Content-Security-Policy.
//   node scripts/build.mjs        (npm run build)
// The pages are prerendered, so there is no request to mint a nonce for. Every inline script in a
// prerendered document (the theme boot script and React's payload) is allowed by its sha256 instead,
// and only on its own path:
//   pass 1  next build, then read the inline scripts out of each document
//   pass 2  next build again with their hashes in .csp.json, from which next.config.ts writes one
//           policy a page
//   check   no document of pass 2 may contain an inline script the policy of its path does not
//           allow, otherwise the build fails here instead of shipping a page its own policy blocks
import { spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import { existsSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { boards } from "./board.mjs";
import { notices } from "./licences.mjs";
import { sync } from "./sync.mjs";
import { SPECIAL, wiki } from "./wiki.mjs";

const OUT = ".csp.json";
// Where the prerendered documents are depends on who runs the build: `next build` alone writes
// them into server/app, a build under a deployment adapter (Vercel) may keep them in
// server/route-cache only. Both are read; the same document in two places hashes the same.
const ROOTS = [".next/server/app", ".next/server/route-cache"];

/** the path a document is served at; every not-found and error document is "404", the default policy */
function pathOf(file) {
  const name = file.replace(/\\/g, "/").replace(/\.html$/, "").replace(/^.*?server\/(app|route-cache)\//, "").split("/").filter((p) => !/^\(.*\)$/.test(p)).join("/");
  // the page behind [slug] is what an address that is no article gets
  if (/(^|\/)(_|404|500|\[)/.test(name)) return "404";
  // route-cache keeps a page under a hashed folder, the front page as <hash>/$/index.html
  const page = name.replace(/^.*\//, "");
  return page === "index" || page === "" ? "/" : inWiki.has(page) ? `/wiki/${page}` : `/${page}`;
}

/** path -> sorted hashes of its inline scripts */
function inlineScripts() {
  const files = ROOTS.filter((d) => existsSync(d)).flatMap((d) => readdirSync(d, { recursive: true }).map((f) => join(d, String(f)))).filter((f) => f.endsWith(".html"));
  if (!files.length) {
    console.error(`csp: no prerendered document found under ${ROOTS.join(" or ")}`);
    if (existsSync(".next/server")) console.error(readdirSync(".next/server", { recursive: true }).map(String).filter((f) => !/chunks|\.map$/.test(f)).join("\n"));
    process.exit(1);
  }
  const out = {};
  for (const f of files) {
    const set = new Set(out[pathOf(f)]);
    for (const m of readFileSync(f, "utf8").matchAll(/<script(?![^>]*\ssrc=)[^>]*>([\s\S]*?)<\/script>/g))
      if (m[1]) set.add(`'sha256-${createHash("sha256").update(m[1]).digest("base64")}'`);
    out[pathOf(f)] = [...set].sort();
  }
  return out;
}

function build() {
  const r = spawnSync("next", ["build"], { stdio: "inherit", shell: process.platform === "win32" });
  if (r.status !== 0) process.exit(r.status ?? 1);
}

if (process.env.SYNC !== "0") await sync();
notices();
if (existsSync("scripts/board.still.gz")) boards();
// no article is named like a page of the site (scripts/wiki.mjs sees to it), so the last part of a path is enough
const inWiki = new Set([...SPECIAL, ...wiki().map((a) => a.slug)]);
rmSync(OUT, { force: true });
build();
const first = inlineScripts();
console.log(`\ncsp: ${Object.keys(first).length} documents, ${new Set(Object.values(first).flat()).size} inline scripts hashed, building again with the policies\n`);
writeFileSync(OUT, JSON.stringify(first));
build();

const bad = Object.entries(inlineScripts()).flatMap(([path, hashes]) => hashes.filter((h) => !first[path]?.includes(h)).map((h) => `${path} ${h}`));
if (bad.length) {
  console.error(`csp: ${bad.length} inline script(s) of the final build are not in the policy of their page; the two passes differ\n${bad.join("\n")}`);
  process.exit(1);
}
const { headers: rules, staticRoutes } = JSON.parse(readFileSync(".next/routes-manifest.json", "utf8"));
// a page without hashes of its own would be served with the not-found page's policy, which blocks its scripts:
// it looks right and is dead. That was the front page on Vercel in December 2026, recorded as "/index"
const bare = staticRoutes.map((r) => r.page).filter((p) => !/^\/(_|api\/)|\./.test(p) && !first[p]?.length);
if (bare.length || !first["/"]) { console.error(`csp: no hashes for ${bare.join(" ") || "/"}, only for ${Object.keys(first).join(" ")}`); process.exit(1); }
const policy = (source) => rules.find((r) => r.source === source)?.headers.find((h) => h.key === "Content-Security-Policy")?.value ?? "";
for (const [path, hashes] of Object.entries(first))
  if (path !== "404" && !(hashes.length && hashes.every((h) => policy(path).includes(h)))) { console.error(`csp: the policy of ${path} in the build output does not carry its hashes`); process.exit(1); }
console.log(`csp: ok, ${Object.keys(first).length} policies, the longest ${Math.max(...Object.keys(first).map((p) => policy(p).length))} bytes`);
