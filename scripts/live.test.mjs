// npm test: the channels are read from the packages repository, and published turns true there, while the tree is closed.
import assert from "node:assert/strict";
import { test } from "node:test";
import { zstdCompressSync } from "node:zlib";
import { BRAND, SOURCE, names } from "../lib/brand.mjs";
import live from "../lib/data/live.json" with { type: "json" };
import { readLive } from "../lib/live/read.mjs";
import { sourceFiles } from "../lib/live/xbps.mjs";
import { DESKTOP } from "../lib/size.ts";

const plist = (/** @type {string[]} */ names) => `<plist><dict>\n${names.map((n) => `\t<key>${n}</key>\n\t<dict>\n\t\t<key>pkgver</key>\n\t\t<string>${n}-1_1</string>\n\t</dict>`).join("\n")}\n</dict></plist>`;
/** a tar with one member @param {string} name @param {string} text */
function tar(name, text) {
  const body = Buffer.from(text), head = Buffer.alloc(512), out = Buffer.alloc(Math.ceil(body.length / 512) * 512);
  head.write(name, 0); head.write(body.length.toString(8).padStart(11, "0"), 124); body.copy(out);
  return Buffer.concat([head, out, Buffer.alloc(1024)]);
}
// as the site knows it just before the first publish
names.published = false;
const told = [{ sha: "a".repeat(40), date: "2026-12-26T00:00:00Z", subject: "one" }];

/** @param {boolean} out whether testing is there */
async function reading(out) {
  const asked = /** @type {string[]} */ ([]), real = globalThis.fetch;
  globalThis.fetch = /** @type {any} */ (async (/** @type {string} */ url) => {
    asked.push(url);
    if (!out || !url.startsWith(`${BRAND.packages}/testing/`)) return new Response("", { status: 404 });
    if (url.endsWith("release.json")) return Response.json({ commit: "c", date: "2026-12-26", sha256: "s" });
    if (url.endsWith("x86_64-repodata")) return new Response(zstdCompressSync(tar("index.plist", plist(["oxcy", "xcywm", "oxcy-base"]))));
    return new Response(null, { headers: { "content-length": "7" } });
  });
  try { return { asked, now: await readLive(told) }; } finally { globalThis.fetch = real; }
}

test("a published channel is found while nobody can open the tree", async () => {
  const { asked, now } = await reading(true);
  assert.deepEqual(now.testing?.packages.map((p) => p.name), ["oxcy", "xcywm", "oxcy-base"]);
  assert.deepEqual(now.testing?.sources.map((s) => s.size), [7, 7]);
  assert.equal(now.commits[0].sha, told[0].sha);
  assert.deepEqual(asked.filter((u) => u.startsWith(SOURCE)), []);
});
test("before the first publish there is no channel, and that is no error", async () => {
  assert.equal((await reading(false)).now.testing, null);
});
test("our own GPL packages have their source beside them", () => {
  const pkg = (/** @type {string} */ name) => /** @type {any} */ ({ name, ver: "1_1" });
  assert.deepEqual(sourceFiles(["oxcy", "xcywm", "xcysh"].map(pkg)), ["oxcy-1_1-source.tar", "xcywm-1_1-source.tar"]);
});
test("the desktop's packages are known by name", () => {
  assert.equal(live.testing.packages.filter((p) => DESKTOP.test(p.name)).length, 9);
});
