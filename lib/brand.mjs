// The names the site shows, the names the repository has, and the names the history says. Everything read out of the
// tree (the explorer, the facts, the comparison, the commit feed, the package index) passes through brand(), and every
// link into it through origin(), which turns a shown path back into the real one. Today's names are in
// lib/data/brand.json, the sets that came before it in lib/data/former.json, both written by `npm run rename`; the
// rules below are for the time before the first of those sets and never change again.
// The sync looks which names main carries: while they are others than the site's, lib/data/names.json has them as `was`.
// A package's file keeps the name its channel has (lib/live/read.mjs), because a channel is renamed by its own next publish.
// scripts/brand.mjs proves on every build that origin(brand(path)) is the path, for every file.

import BRAND from "./data/brand.json" with { type: "json" };
import FORMER from "./data/former.json" with { type: "json" };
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

/** from every earlier set to today's @type {(s: string) => string} */
const chain = (s) => [.../** @type {Record<string, string>[]} */ (FORMER), ...(names.was ? [names.was] : [])].reduce((t, set) => way(set)(t), s);
/** @type {Map<object, (s: string) => string>} */
const ways = new Map();
const way = (/** @type {Record<string, string>} */ set) => { let f = ways.get(set); if (!f) ways.set(set, f = renamer(set, BRAND)); return f; };

const EACH = "greet|files|play|view|shot";
/** in order: a rule never sees what an earlier one already took @type {[RegExp, string][]} */
const TO = [
  // the first spelling of the system, of the theme and of the desktop
  [/kyzen(OS|os|-noir)/g, "kyzn$1"], [/KYZENOS/g, "KYZNOS"], [/kyzen/gi, "kzde"],
  [/nu11 overhead([.,]) vø1d underneath/g, "Zero overhead$1 Void underneath"],
  [/n\u0337?[uµμ]11\/\/v[øo]1[dđ]|NULL\/\/VOID/gu, "kyznOS"],
  [/os\.xcy\.cx/g, "kyzn.cc"],
  [/NULL-VOID/g, "kyznOS"], [/null-void/g, "kyznos"], [/NULL\.VOID/g, "KYZN.OS"],
  // the kernel, the base packages, and what is named after the system rather than after its tool
  [/nullvoid-kernel-tuning/g, "kz-tuning"], [/nullvoid-kernel/g, "linux-kyzn"], [/NULLVOID-KERNEL/g, "LINUX-KYZN"],
  [/nullvoid-base-system/g, "kz-base"], [/nullvoid-boot-guard/g, "kz-guard"], [/nullvoid-nullwm/g, "kzde"],
  [/nullvoid-tweaks/g, "kyzn-tweaks"],
  [/((?:etc|lib|share|run|log|docs|doc|cache|state|\.config)\/)nullvoid(?![\w])/g, "$1kyzn"],
  [/(?<=\w-)nullvoid/g, "kyzn"], [/NULLVOID_/g, "KYZN_"],
  // the desktop
  [/(etc\/xdg\/)nullwm/g, "$1kzde"],
  [/nullwm[-_]shell/g, "kzsh"], [/NULLWM[-_]SHELL/g, "KZSH"],
  [new RegExp(`nullwm[-_](${EACH})(?![a-z])`, "g"), "kz$1"],
  [/nullwm/g, "kzwm"], [/NULLWM/g, "KZWM"], [/NullWm/g, "KzWm"],
  // the tool
  [/nullvoid/g, "kz"], [/NULLVOID/g, "KZ"], [/Nullvoid/g, "Kz"],
];
/** NULL the desktop, in prose; C's NULL stays what it is */
const DESKTOP = /(?<![\w-])NULL(?![\w-]|,\s*(?:NULL|0)|\)|;| (?:deref|DEREF|pointer|ptr|byte|check))/g;

/** @type {[RegExp, string][]} */
const FROM = [
  [/(etc\/xdg\/)kzde/g, "$1nullwm"], [/kzde/g, "nullvoid-nullwm"],
  [/linux-kyzn/g, "nullvoid-kernel"], [/kz-tuning/g, "nullvoid-kernel-tuning"], [/kz-base/g, "nullvoid-base-system"], [/kz-guard/g, "nullvoid-boot-guard"],
  [new RegExp(`kz(${EACH})(?![a-z])`, "g"), "nullwm-$1"], [/kzsh/g, "nullwm-shell"], [/kzwm/g, "nullwm"],
  [/kyzn/g, "nullvoid"], [/(?<![a-z])kz(?![a-z])/g, "nullvoid"], [/\bKZ\b/g, "NULLVOID"],
];

/** a replacement that keeps a column of text a column: what a name loses, the gap after it gains
 *  @param {string} s @param {RegExp} re @param {string} to */
const swap = (s, re, to) => s.replace(re, (m, ...a) => {
  const at = /** @type {number} */ (a.find((x) => typeof x === "number")), out = m.replace(new RegExp(re.source.replace(/^\(\?<[=!][^)]*\)/, "")), to);
  return /^ {2}/.test(s.slice(at + m.length, at + m.length + 2)) ? out.padEnd(m.length) : out;
});

/** @param {string} s @param {boolean} [prose] false for C and patches, where NULL is a pointer */
export const brand = (s, prose = true) => {
  const t = TO.reduce((x, [re, to]) => swap(x, re, to), s);
  return chain(prose ? swap(t, DESKTOP, "kzde") : t);
};

/** every string of a value; a string that is a link into the repository stays one that works
 *  @template T @param {T} v @returns {T} */
export const brandAll = (v) => /** @type {any} */ (
  typeof v === "string" ? (v.startsWith(SOURCE) ? v : brand(v)) : Array.isArray(v) ? v.map(brandAll)
    : v && typeof v === "object" ? Object.fromEntries(Object.entries(v).map(([k, x]) => [k, brandAll(x)])) : v);

/** a shown path → the names it had before, the latest first @param {string} path @returns {string[]} */
export const former = (path) => {
  const sets = /** @type {Record<string, string>[]} */ (FORMER), first = sets[0] ? renamer(BRAND, sets[0])(path) : path;
  return [...new Set([...sets.toReversed().map((set) => renamer(BRAND, set)(path)), FROM.reduce((x, [re, to]) => x.replace(re, to), first)])];
};
/** a shown path → what it is called on main @param {string} path */
export const origin = (path) => (names.was ? renamer(BRAND, names.was)(path) : path);
