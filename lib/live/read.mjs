// The live state of the repository under the names the site shows, read without the GitHub API (whose anonymous quota is shared by
// everyone behind one address): the commit feed, and the files of the releases themselves.
import { BRAND, SOURCE as REPO, brand, brandAll, names } from "../brand.mjs";
import { mask, ELSEWHERE } from "../mask.mjs";
import { recent } from "../shown.mjs";
import { fileOf, readIndex, sourceFiles } from "./xbps.mjs";

/** the packages have a repository of their own, which anybody can open, whether the tree is open or not */
const DL = BRAND.packages;

/** @param {string} url @param {RequestInit} [init] */
async function get(url, init) {
  const r = await fetch(url, { signal: AbortSignal.timeout(12_000), ...init });
  if (!r.ok) throw new Error(`${r.status} ${url}`);
  return r;
}
/** @param {string} s */
const text = (s) => s.replace(/<[^>]+>/g, "").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&#39;/g, "'").replace(/&quot;/g, '"').replace(/&amp;/g, "&");

/** @typedef {{ sha: string, date: string, subject: string }} Head */

/** the newest commits of main, newest first @returns {Promise<Head[]>} */
export async function readCommits() {
  const xml = await (await get(`${REPO}/commits/main.atom`)).text();
  return recent([...xml.matchAll(/<entry>([\s\S]*?)<\/entry>/g)].map((m) => {
    // the title is cut at 72 characters; the first line of the body is the whole subject
    const body = text(text(m[1].match(/<content[^>]*>([\s\S]*?)<\/content>/)?.[1] ?? "")).trim(), subject = mask(body.split("\n")[0]);
    return { sha: m[1].match(/Commit\/([0-9a-f]{40})/)?.[1] ?? "", date: m[1].match(/<updated>([^<]+)/)?.[1] ?? "", subject: ELSEWHERE.test(subject) ? "(subject not shown)" : subject };
  }).filter((c) => c.sha));
}

/** one channel: what release.json says and the packages of its signed index; null when it does not exist
 *  @param {"testing" | "stable"} channel */
export async function readChannel(channel) {
  const head = await fetch(`${DL}/${channel}/release.json`, { signal: AbortSignal.timeout(12_000) });
  if (head.status === 404) return null;
  if (!head.ok) throw new Error(`${head.status} ${channel}/release.json`);
  const rel = await head.json();
  const packages = readIndex(new Uint8Array(await (await get(`${DL}/${channel}/x86_64-repodata`)).arrayBuffer())).filter((p) => !ELSEWHERE.test(p.name + p.desc));
  const sources = await Promise.all(sourceFiles(packages).map(async (file) => {
    const r = await get(`${DL}/${channel}/${file}`, { method: "HEAD" });
    return { file, size: +(r.headers.get("content-length") ?? 0) };
  }));
  return { channel, commit: String(rel.commit), date: String(rel.date), sha256: String(rel.sha256), packages, sources };
}

/** the frozen releases; none before the first one @returns {Promise<{ channels: string[], releases: { tag: string, date?: string }[] }>} */
export async function readLedger() {
  const r = await fetch(`${DL}/ledger/index.json`, { signal: AbortSignal.timeout(12_000) });
  if (r.status === 404 && !names.published) return { channels: [], releases: [] };
  if (!r.ok) throw new Error(`${r.status} ledger/index.json`);
  const j = await r.json();
  return { channels: Object.keys(j.channels ?? {}), releases: (j.releases ?? []).map((/** @type {any} */ r) => (typeof r === "string" ? { tag: r } : { tag: String(r.tag ?? r.version ?? ""), date: r.date })) };
}

/** a channel under the names the site shows; what is fetched keeps the name of its file there
 *  @param {NonNullable<Awaited<ReturnType<typeof readChannel>>>} c */
const shown = (c) => ({
  ...brandAll(c),
  packages: c.packages.map((p) => ({ ...brandAll(p), file: fileOf(p) })),
  sources: c.sources.map((s) => ({ ...s, shown: brand(s.file) })),
});

/** @param {Head[]} [told] the newest commits, when the tree is not open and so cannot be asked */
export async function readLive(told) {
  const [commits, testing, stable, ledger] = await Promise.all([told ?? readCommits(), readChannel("testing"), readChannel("stable"), readLedger()]);
  // a channel that was there does not vanish: once published, no packages is an outage
  if (!commits.length || (testing ? !testing.packages.length : names.published)) throw new Error("the repository answered without commits or packages");
  return { at: new Date().toISOString(), ...brandAll({ commits, ledger }), testing: testing && shown(testing), stable: stable && shown(stable) };
}
