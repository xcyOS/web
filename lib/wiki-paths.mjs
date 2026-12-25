// Which addresses under /wiki are pages. An address that is none is sent to the search with its words
// before the server looks at it: a page made on request would carry scripts that its policy, written
// at build time, does not know.
import { existsSync, readFileSync } from "node:fs";
import { BRAND } from "./brand.mjs";
import former from "./data/former.json" with { type: "json" };
import { renamer } from "./names.mjs";

/** a pattern that matches exactly these words, with shared beginnings written once @param {string[]} words @returns {string} */
export function oneOf(words) {
  const by = Map.groupBy(words, (w) => w[0] ?? "");
  const parts = [...by].map(([c, list]) => {
    if (!c) return "";
    let n = 1;
    while (list.length && list[0].length > n && list.every((w) => w[n] === list[0][n])) n++;
    const rest = list.map((w) => w.slice(n));
    return list[0].slice(0, n) + (rest.length === 1 ? rest[0] : oneOf(rest));
  });
  // single characters are cheaper as a set
  const single = parts.filter((p) => p.length === 1 && p !== "-"), more = parts.filter((p) => p.length > 1 || p === "-"), set = single.length > 1 ? [`[${single.join("")}]`] : single, end = parts.includes("");
  const all = [...set, ...more];
  return `${all.length === 1 && !end ? all[0] : `(?:${all.join("|")})`}${end ? "?" : ""}`;
}

/** the addresses that carried a name of an earlier set, each with the one it has now @returns {[from: string, to: string][]} */
export function movedPaths() {
  const names = existsSync(".wiki/index.json") ? JSON.parse(readFileSync(".wiki/index.json", "utf8")).names : [];
  const paths = [...[...readFileSync("lib/pages.ts", "utf8").matchAll(/path: "(\/[\w-]+)"/g)].map((m) => m[1]), ...names.map((/** @type {string} */ n) => `/wiki/${n}`)], has = new Set(paths);
  // the latest set last: where two sets used one word, its later meaning wins
  const moved = new Map(/** @type {Record<string, string>[]} */ (former).flatMap((set) => { const old = renamer(BRAND, set); return paths.map((p) => /** @type {[string, string]} */ ([old(p), p])).filter(([a, b]) => a !== b && !has.has(a)); }));
  // the article on the system is named after it; the id may be the same word, and then the line above leads back to the id
  const [own, ...earlier] = [BRAND, ...former].map((set) => `/wiki/${set.system.toLowerCase()}`);
  if (has.has(own)) for (const old of earlier) if (!has.has(old)) moved.set(old, own);
  return [...moved];
}

/** the redirect rule's source for everything that is not in the list */
export function unknownWiki() {
  if (!existsSync(".wiki/index.json")) return null;
  const source = `/wiki/:words((?!${oneOf(JSON.parse(readFileSync(".wiki/index.json", "utf8")).names)}$)[^/]+)`;
  if (source.length > 3800) throw new Error(`wiki: the rule for unknown articles is ${source.length} characters long; Vercel takes 4,096`);
  return source;
}
