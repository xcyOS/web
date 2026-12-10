// Production build with a hash-based Content-Security-Policy.
//   node scripts/build.mjs        (npm run build)
// The page is prerendered, so there is no request to mint a nonce for. Every inline script in the
// prerendered HTML (the theme boot script and React's payload) is allowed by its sha256 instead:
//   pass 1  next build, then read the inline scripts out of the prerendered documents
//   pass 2  next build again with their hashes in CSP_SCRIPT_HASHES, which next.config.ts writes
//           into the script-src of the policy
//   check   the HTML of pass 2 must not contain an inline script the policy does not allow,
//           otherwise the build fails here instead of shipping a page its own policy blocks
import { spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import { existsSync, readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";

// Where the prerendered documents are depends on who runs the build: `next build` alone writes
// them into server/app, a build under a deployment adapter (Vercel) may keep them in
// server/route-cache only. Both are read; the same document in two places hashes the same.
const ROOTS = [".next/server/app", ".next/server/route-cache"];

function documents() {
  return ROOTS.filter((d) => existsSync(d))
    .flatMap((d) => readdirSync(d, { recursive: true }).map((f) => join(d, String(f))))
    .filter((f) => f.endsWith(".html"));
}

function inlineScripts() {
  const files = documents();
  if (!files.length) {
    console.error(`csp: no prerendered document found under ${ROOTS.join(" or ")}`);
    if (existsSync(".next/server")) console.error(readdirSync(".next/server", { recursive: true }).map(String).filter((f) => !/chunks|\.map$/.test(f)).join("\n"));
    process.exit(1);
  }
  console.log(`csp: reading ${files.length} prerendered documents\n${files.map((f) => "  " + f).join("\n")}`);
  const out = new Set();
  for (const f of files) {
    const html = readFileSync(f, "utf8");
    for (const m of html.matchAll(/<script(?![^>]*\ssrc=)[^>]*>([\s\S]*?)<\/script>/g))
      if (m[1]) out.add(`'sha256-${createHash("sha256").update(m[1]).digest("base64")}'`);
  }
  return [...out].sort();
}

function build(env = {}) {
  const r = spawnSync("next", ["build"], { stdio: "inherit", shell: process.platform === "win32", env: { ...process.env, ...env } });
  if (r.status !== 0) process.exit(r.status ?? 1);
}

build();
const first = inlineScripts();
console.log(`\ncsp: ${first.length} inline scripts hashed, building again with the policy\n`);
build({ CSP_SCRIPT_HASHES: first.join(" ") });

const allowed = new Set(first), missing = inlineScripts().filter((h) => !allowed.has(h));
if (missing.length) {
  console.error(`csp: ${missing.length} inline script(s) of the final build are not in the policy; the two passes differ`);
  process.exit(1);
}
const policy = JSON.parse(readFileSync(".next/routes-manifest.json", "utf8")).headers
  .flatMap((h) => h.headers).filter((h) => h.key === "Content-Security-Policy").map((h) => h.value).sort((a, b) => b.length - a.length)[0] || "";
if (!first.length || !first.every((h) => policy.includes(h))) { console.error("csp: the policy in the build output does not carry the hashes"); process.exit(1); }
console.log(`csp: ok, ${first.length} hashes in a ${policy.length} byte policy`);
