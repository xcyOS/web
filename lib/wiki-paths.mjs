// Which addresses under /wiki are pages. An address that is none is sent to the search with its words
// before the server looks at it: a page made on request would carry scripts that its policy, written
// at build time, does not know.
import { existsSync, readFileSync } from "node:fs";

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

/** the redirect rule's source for everything that is not in the list */
export function unknownWiki() {
  if (!existsSync(".wiki/index.json")) return null;
  const source = `/wiki/:words((?!${oneOf(JSON.parse(readFileSync(".wiki/index.json", "utf8")).names)}$)[^/]+)`;
  if (source.length > 3800) throw new Error(`wiki: the rule for unknown articles is ${source.length} characters long; Vercel takes 4,096`);
  return source;
}
