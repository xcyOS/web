// The names the site shows, and the names the repository has. Everything read out of the tree (the explorer, the facts,
// the comparison, the commit feed, the package index) passes through brand(), and every link into it through origin(),
// which turns a shown path back into the real one. The site's names are in lib/data/brand.json. The sync looks which
// names main carries: while they are others, lib/data/names.json has them as `was`, and otherwise both do nothing.
// A package's file keeps the name its channel has (lib/live/read.mjs), because a channel is renamed by its own next publish.
// scripts/brand.mjs proves on every build that origin(brand(path)) is the path, for every file.

import BRAND from "./data/brand.json" with { type: "json" };
import now from "./data/names.json" with { type: "json" };
import { renamer } from "./names.mjs";

/** what everything is called, and where it lives, with the keys of brand.json in the system's repository */
export { BRAND };
/** The repository: the sync clones it, and every link to source, history, issues and packages leads into it. */
export const SOURCE = `https://github.com/${BRAND.repository}`;
export const SITE_SOURCE = `https://github.com/${BRAND.site_repository}`;

/** was: the names of main, when they are not the site's. open: a visitor can open the repository on GitHub. published:
    the testing channel answers, so there is a file to link to; until then a page says that it waits, and shows the last
    build. The sync sets all three for the build that is running.
    @type {{ was: Record<string, string> | null, open: boolean, published: boolean }} */
export const names = { ...now };

/** a text of the repository, under the names the site shows @param {string} s */
export const brand = (s) => (names.was ? renamer(names.was, BRAND)(s) : s);

/** every string of a value; a string that is a link into the repository stays one that works
 *  @template T @param {T} v @returns {T} */
export const brandAll = (v) => /** @type {any} */ (
  typeof v === "string" ? (v.startsWith(SOURCE) ? v : brand(v)) : Array.isArray(v) ? v.map(brandAll)
    : v && typeof v === "object" ? Object.fromEntries(Object.entries(v).map(([k, x]) => [k, brandAll(x)])) : v);

/** a shown path → what it is called on main @param {string} path */
export const origin = (path) => (names.was ? renamer(BRAND, names.was)(path) : path);
