import type { NextConfig } from "next";

import { execFileSync } from "node:child_process";

// The security headers of the static site, carried over. The page is prerendered, so it cannot use
// per-request nonces. Instead scripts/build.mjs builds twice: the first pass tells it the sha256 of
// every inline script in the prerendered HTML (the theme boot script and React's payload), the
// second pass gets them in CSP_SCRIPT_HASHES and writes them into the policy, and the result is
// checked again. Both passes must produce the same HTML, hence the build id taken from the commit.
// `next dev` gets a relaxed policy.
const dev = process.env.NODE_ENV !== "production";
const hashes = process.env.CSP_SCRIPT_HASHES || "";
const commit = () => {
  if (process.env.VERCEL_GIT_COMMIT_SHA) return process.env.VERCEL_GIT_COMMIT_SHA;
  try { return execFileSync("git", ["rev-parse", "HEAD"], { encoding: "utf8" }).trim(); } catch { return "local"; }
};
const csp = [
  "default-src 'none'",
  dev ? "script-src 'self' 'unsafe-inline' 'unsafe-eval'" : `script-src 'self' ${hashes}`.trim(),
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
  async headers() {
    return [
      {
        source: "/(.*)",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "X-Frame-Options", value: "DENY" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(), payment=(), usb=(), browsing-topics=()" },
          { key: "Cross-Origin-Opener-Policy", value: "same-origin" },
          { key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains" },
        ],
      },
      // documents carry the full policy with the script hashes
      { source: "/((?!_next/|explorer/).*)", headers: [{ key: "Content-Security-Policy", value: csp }] },
      // assets need none of that: a short policy, which is also the policy the two workers run under
      { source: "/_next/:path*", headers: [{ key: "Content-Security-Policy", value: assets }] },
      { source: "/explorer/:path*", headers: [{ key: "Content-Security-Policy", value: assets }] },
      // explorer preview chunks carry a content hash in their name
      { source: "/explorer/repo-:chunk.json", headers: [{ key: "Cache-Control", value: "public, max-age=31536000, immutable" }] },
      { source: "/og.jpg", headers: [{ key: "Cache-Control", value: "public, max-age=86400" }] },
    ];
  },
};

export default nextConfig;
