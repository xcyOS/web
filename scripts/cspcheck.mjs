// node scripts/cspcheck.mjs [url]
//
// Fails if a page is served with a policy that blocks one of its own inline scripts: such a page looks
// right and is dead, no button works and nothing moves. Run it against the deployed site after a release
// (npm run cspcheck -- https://os.xcy.cx/): a build on the host lays its files out differently
// from a local one, and in December 2026 only the deployed front page had the wrong policy. Needs nothing but Node.
import { createHash } from "node:crypto";

const base = process.argv[2] || "http://localhost:3000/";
const map = await (await fetch(new URL("/sitemap.xml", base))).text();
const paths = [...new Set(["/", ...[...map.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => new URL(m[1]).pathname), "/no-such-page"])];
let bad = 0;
await Promise.all(paths.map(async (path) => {
  const r = await fetch(new URL(path, base)), html = await r.text(), csp = r.headers.get("content-security-policy") ?? "";
  const scripts = [...html.matchAll(/<script(?![^>]*\ssrc=)[^>]*>([\s\S]*?)<\/script>/g)].map((m) => m[1]).filter(Boolean);
  const blocked = scripts.filter((s) => !csp.includes(createHash("sha256").update(s).digest("base64"))).length;
  if (!csp || !scripts.length || blocked) { bad++; console.error(`cspcheck: ${path} (${r.status}): ${blocked} of ${scripts.length} inline scripts blocked${csp ? "" : ", no policy"}`); }
}));
if (bad) process.exit(1);
console.log(`cspcheck: ok, ${paths.length} pages run all their scripts`);
