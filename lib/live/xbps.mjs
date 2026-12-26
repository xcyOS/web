// Reads what a channel publishes: `x86_64-repodata` is a zstd-compressed tar whose index.plist lists
// every package with its version, sizes, checksum and dependencies. The same reader serves the build
// (scripts/sync.mjs) and the live endpoint (app/api/live), so both show the index clients read.
import { zstdDecompressSync } from "node:zlib";
import { brand } from "../brand.mjs";

/** @typedef {{ name: string, ver: string, size: number, installed: number, sha256: string, desc: string, license: string, src: string, deps: string[], cmds: string[] }} Pkg */

/** the text of one member of a tar archive @param {Buffer} tar @param {string} want */
function member(tar, want) {
  for (let at = 0; at + 512 <= tar.length; ) {
    const name = tar.toString("latin1", at, at + 100).replace(/\0.*$/s, "");
    if (!name) return "";
    const size = parseInt(tar.toString("latin1", at + 124, at + 136), 8) || 0;
    if (name === want) return tar.toString("utf8", at + 512, at + 512 + size);
    at += 512 + Math.ceil(size / 512) * 512;
  }
  return "";
}

/** @param {string} s */
const plain = (s) => s.replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&apos;/g, "'").replace(/&amp;/g, "&");

/** @param {Uint8Array} bytes @returns {Pkg[]} */
export function readIndex(bytes) {
  const xml = member(zstdDecompressSync(bytes), "index.plist");
  const out = [];
  // the plist is one dict of dicts and is written with one tab per level: a package opens at one tab
  for (const m of xml.matchAll(/^\t<key>([^<]+)<\/key>\n\t<dict>\n([\s\S]*?)^\t<\/dict>/gm)) {
    const body = m[2];
    const str = (/** @type {string} */ k) => plain(body.match(new RegExp(`<key>${k}</key>\\s*<string>([^<]*)`))?.[1] ?? "");
    const num = (/** @type {string} */ k) => +(body.match(new RegExp(`<key>${k}</key>\\s*<integer>(\\d+)`))?.[1] ?? 0);
    const list = (/** @type {string} */ k) => [...(body.match(new RegExp(`<key>${k}</key>\\s*<array>([\\s\\S]*?)</array>`))?.[1] ?? "").matchAll(/<string>([^<]*)/g)].map((x) => plain(x[1]));
    const name = plain(m[1]), ver = str("pkgver").slice(name.length + 1);
    out.push({
      name, ver, size: num("filename-size"), installed: num("installed_size"), sha256: str("filename-sha256"), desc: str("short_desc"),
      license: str("license"), src: str("sourcepkg") || name, deps: list("run_depends"),
      cmds: list("provides").filter((p) => p.startsWith("cmd:")).map((p) => p.slice(4).replace(/-[^-]+$/, "")),
    });
  }
  return out;
}

/** the GPL packages we build go up beside their source, our own too (ADR-X74, ADR-X106) */
const WITH_SOURCE = ["linux-xcyos", "linux-xcyos-zen", "greetd", "oxcy", "xcywm", "appbench"];
/** @param {Pkg[]} pkgs */
export const sourceFiles = (pkgs) => pkgs.filter((p) => WITH_SOURCE.includes(brand(p.name))).map((p) => `${p.name}-${p.ver}-source.tar`);
/** @param {Pick<Pkg, "name" | "ver">} p */
export const fileOf = (p) => `${p.name}-${p.ver}.x86_64.xbps`;
