// Production build for os.xcy.cx (run by Vercel: `npm run build`, output in dist/).
// Minifies main.js and styles.css with esbuild, gives them content-hashed names under
// /assets/ (cached for a year), and rewrites index.html to point at them. The source
// files stay readable and work as-is with any static server for local preview.
import { createHash } from "node:crypto";
import { cpSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";

const OUT = "dist";
const SKIP = new Set(["dist", "node_modules", "build.mjs", "snapshot.mjs", "repo.json", "package.json", "package-lock.json", "README.md", ".vercel"]);

let esbuild = null;
try { esbuild = await import("esbuild"); } catch { console.warn("esbuild not installed: shipping unminified assets"); }

rmSync(OUT, { recursive: true, force: true });
mkdirSync(`${OUT}/assets`, { recursive: true });
for (const f of ["index.html", "favicon.svg", "og.jpg", "robots.txt", "fonts", "vercel.json"]) if (!SKIP.has(f)) cpSync(f, `${OUT}/${f}`, { recursive: true });

async function asset(src, loader, text) {
  let code = text ?? readFileSync(src, "utf8");
  if (esbuild) code = (await esbuild.transform(code, { loader, minify: true, target: loader === "css" ? ["chrome111", "safari16.4", "firefox113"] : "es2020", legalComments: "none" })).code;
  const hash = createHash("sha256").update(code).digest("hex").slice(0, 10);
  const name = src.replace(/\.(\w+)$/, `.${hash}.$1`);
  writeFileSync(`${OUT}/assets/${name}`, code);
  return { name, bytes: code.length };
}

const css = await asset("styles.css", "css");
// the repository mirror gets a content hash too, and main.js is rewritten to fetch that name
const repoSrc = readFileSync("repo.json", "utf8");
const repoName = `repo.${createHash("sha256").update(repoSrc).digest("hex").slice(0, 10)}.json`;
writeFileSync(`${OUT}/assets/${repoName}`, repoSrc);
// its preview chunks carry their own content hash in the name (snapshot.mjs) and sit beside it
const chunks = JSON.parse(repoSrc).chunks ?? [];
for (const c of chunks) cpSync(c, `${OUT}/assets/${c}`);
const stray = readdirSync(".").filter((f) => /^repo-\d+\..*\.json$/.test(f) && !chunks.includes(f));
if (stray.length) throw new Error(`preview chunks not named by repo.json: ${stray.join(", ")} (run node snapshot.mjs)`);
const mainSrc = readFileSync("main.js", "utf8");
if (!mainSrc.includes('REPO_URL = "repo.json"')) throw new Error("main.js no longer names repo.json");
const js = await asset("main.js", "js", mainSrc.replace('REPO_URL = "repo.json"', `REPO_URL = "/assets/${repoName}"`));
let html = readFileSync("index.html", "utf8");
html = html.replace(/href="styles\.css(\?v=[^"]*)?"/, `href="/assets/${css.name}"`).replace(/src="main\.js(\?v=[^"]*)?"/, `src="/assets/${js.name}"`);
if (!html.includes(css.name) || !html.includes(js.name)) throw new Error("index.html no longer references styles.css / main.js");
// the Content-Security-Policy in vercel.json allows the one inline script (the theme bootstrap) by its
// hash: fail the build, with the value to paste, if that script and the header ever drift apart
const inline = [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].map((m) => `'sha256-${createHash("sha256").update(m[1]).digest("base64")}'`);
const csp = JSON.parse(readFileSync("vercel.json", "utf8")).headers.flatMap((h) => h.headers).find((h) => h.key === "Content-Security-Policy")?.value ?? "";
for (const h of inline) if (!csp.includes(h)) throw new Error(`vercel.json CSP does not allow the inline script: add ${h} to script-src`);
writeFileSync(`${OUT}/index.html`, html);
console.log(`built ${css.name} (${css.bytes} B), ${js.name} (${js.bytes} B)`);
