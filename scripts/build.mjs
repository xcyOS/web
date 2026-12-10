// Production build with a hash-based Content-Security-Policy.
//   node scripts/build.mjs        (npm run build)
// The page is prerendered, so there is no request to mint a nonce for. Every inline script in the
// prerendered HTML (the theme boot script and React's payload) is allowed by its sha256 instead:
//   pass 1  next build, then read the inline scripts out of .next/server/app/*.html
//   pass 2  next build again with their hashes in CSP_SCRIPT_HASHES, which next.config.ts writes
//           into the script-src of the policy
//   check   the HTML of pass 2 must not contain an inline script the policy does not allow,
//           otherwise the build fails here instead of shipping a page its own policy blocks
import { spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import { readFileSync, readdirSync } from "node:fs";

const APP = ".next/server/app";

function inlineScripts() {
  const out = new Set();
  for (const f of readdirSync(APP).filter((f) => f.endsWith(".html"))) {
    const html = readFileSync(`${APP}/${f}`, "utf8");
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
if (!first.every((h) => policy.includes(h))) { console.error("csp: the policy in the build output does not carry the hashes"); process.exit(1); }
console.log(`csp: ok, ${first.length} hashes in a ${policy.length} byte policy`);
