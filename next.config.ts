import type { NextConfig } from "next";

import { execFileSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import brand from "./lib/data/brand.json" with { type: "json" };
import former from "./lib/data/former.json" with { type: "json" };
import { movedPaths, unknownWiki } from "./lib/wiki-paths.mjs";

// The pages are prerendered, so their policy cannot use per-request nonces. Instead scripts/build.mjs
// builds twice: the first pass tells it the sha256 of every inline script of every document (the theme
// boot script and React's payload) and leaves them in .csp.json, the second pass writes one policy a
// page from that, and the result is checked again. Both passes must produce the same HTML, hence the
// build id taken from the commit. `next dev` gets a relaxed policy.
const dev = process.env.NODE_ENV !== "production";
const hashes: Record<string, string[]> = !dev && existsSync(".csp.json") ? JSON.parse(readFileSync(".csp.json", "utf8")) : {};
const commit = () => {
  if (process.env.VERCEL_GIT_COMMIT_SHA) return process.env.VERCEL_GIT_COMMIT_SHA;
  try { return execFileSync("git", ["rev-parse", "HEAD"], { encoding: "utf8" }).trim(); } catch { return "local"; }
};
const csp = (scripts: string[] = []) => [
  "default-src 'none'",
  dev ? "script-src 'self' 'unsafe-inline' 'unsafe-eval'" : ["script-src 'self'", ...scripts].join(" "),
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data:",
  "font-src 'self'",
  dev ? "connect-src 'self' ws:" : "connect-src 'self'",
  "worker-src 'self'",
  "child-src 'self'",
  "manifest-src 'self'",
  "base-uri 'none'",
  "form-action 'none'",
  "frame-ancestors 'none'",
].join("; ");
const assets = "default-src 'none'; script-src 'self'; connect-src 'self'; worker-src 'self'; frame-ancestors 'none'";

const nextConfig: NextConfig = {
  cacheComponents: true,
  partialPrefetching: true,
  reactCompiler: true,
  poweredByHeader: false,
  generateBuildId: commit,
  async redirects() {
    const unknown = unknownWiki();
    // a former domain leads to the same page here; 307, because xbps follows no 308 and browsers keep one for good
    const domains = former.map((f) => f.domain).filter((d) => d !== brand.domain)
      .map((d) => ({ source: "/:path*", has: [{ type: "host" as const, value: d.replaceAll(".", "\\.") }], destination: `https://${brand.domain}/:path*`, permanent: false }));
    // the addresses from before each rename, and an article that is not there: its words are looked for
    return [...domains, ...[...movedPaths(), ["/wiki/kyzenos", "/wiki/xcyos"], ...(unknown ? [[unknown, "/wiki/search?q=:words"]] : []), ["/source", "/git"], ["/nullvoid", "/oxcy"], ["/null", "/oxcyde"], ["/NULL", "/oxcyde"]].map(([source, destination]) => ({ source, destination, permanent: false }))];
  },
  async headers() {
    return [
      {
        source: "/(.*)",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "X-Frame-Options", value: "DENY" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(), payment=(), usb=()" },
          { key: "Cross-Origin-Opener-Policy", value: "same-origin" },
          { key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains" },
        ],
      },
      // a path that is no page answers with the not-found document, so its hashes are the default
      { source: "/((?!_next/|shell/|explorer/|wikidata/|api/).*)", headers: [{ key: "Content-Security-Policy", value: csp(hashes["404"]) }] },
      ...Object.entries(hashes).filter(([path]) => path !== "404").map(([source, h]) => ({ source, headers: [{ key: "Content-Security-Policy", value: csp(h) }] })),
      { source: "/api/:path*", headers: [{ key: "Content-Security-Policy", value: assets }] },
      // assets need none of that: a short policy, which is also the policy the two workers run under
      { source: "/_next/:path*", headers: [{ key: "Content-Security-Policy", value: assets }] },
      { source: "/explorer/:path*", headers: [{ key: "Content-Security-Policy", value: assets }] },
      { source: "/wikidata/:path*", headers: [{ key: "Content-Security-Policy", value: assets }] },
      { source: "/wikidata/:name.json", headers: [{ key: "Cache-Control", value: "public, max-age=31536000, immutable" }] },
      { source: "/wikidata/src/:name.md", headers: [{ key: "Content-Type", value: "text/plain; charset=utf-8" }] },
      // explorer preview chunks carry a content hash in their name
      { source: "/explorer/repo-:chunk.json", headers: [{ key: "Cache-Control", value: "public, max-age=31536000, immutable" }] },
      { source: "/board/:theme.png", headers: [{ key: "Cache-Control", value: "public, max-age=86400, stale-while-revalidate=604800" }] },
      { source: "/board/cells-:size.gz", headers: [{ key: "Cache-Control", value: "public, max-age=86400, stale-while-revalidate=604800" }] },
      { source: "/shell/:file", headers: [{ key: "Cache-Control", value: "public, max-age=86400, stale-while-revalidate=604800" }] },
      { source: "/og.jpg", headers: [{ key: "Cache-Control", value: "public, max-age=86400" }] },
    ];
  },
};

export default nextConfig;
