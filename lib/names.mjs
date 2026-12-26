// The words a set of names is written with, and the way from one set to another. A set is a brand.json: the site's
// own one (lib/data/brand.json) or the one at the root of the system's repository, which has the same keys.

/** @typedef {Record<string, string>} Names */
/** the parts that are one word each; `id` comes first, so that it wins where the system is called the same */
export const WORDS = ["id", "tool", "desktop", "compositor", "shell", "greeter", "files", "viewer", "player", "shot"];
/** the keys a set must have */
export const KEYS = ["system", ...WORDS, "look", "tagline", "domain", "repository", "site_repository", "packages"];

const up = (/** @type {string} */ s) => s.toUpperCase(), cap = (/** @type {string} */ s) => s[0].toUpperCase() + s.slice(1);
/** the system's name in two parts: its own, and the capitals it ends with (xcyos, OS) @param {string} system @returns {[string, string]} */
export const halves = (system) => { const m = /^(.*[^A-Z])([A-Z]{2,})$/.exec(system); return m ? [m[1], m[2]] : [system, ""]; };
/** how a readout writes the system: XCY.OS @param {string} system */
export const dotted = (system) => halves(system).filter(Boolean).map(up).join(".");
/** the parts of the tagline, one a line @param {string} tagline */
export const sentences = (tagline) => tagline.split(/(?<=\.)\s+/);

/** every spelling of a set of names, in an order that is the same for each set. `free` is a text that may stand
 *  anywhere; a word only counts between things that are not letters @param {Names} b @returns {[form: string, free: boolean][]} */
const forms = (b) => [
  [b.packages, true], [b.repository, true], [b.site_repository, true], [b.tagline, true],
  // in running text the sentences of the tagline are joined with commas
  [sentences(b.tagline).join(" ").replace(/\.\s+/g, ", ").replace(/\.$/, ""), true],
  [b.domain, true], [b.repository.split("/")[0], false], [b.site_repository.split("/")[1], false],
  [b.look, false], [dotted(b.system), false],
  ...WORDS.flatMap((k) => /** @type {[string, boolean][]} */ ([[b[k], false], [up(b[k]), false], [cap(b[k]), false]])),
  [b.system, false], [b.system.toLowerCase(), false], [up(b.system), false], [cap(b.system), false],
];
const quote = (/** @type {string} */ s) => s.replace(/[\\^$.*+?()[\]{}|]/g, "\\$&");
/** a spelling as a pattern. "\boxcy" in a pattern and "\noxcy" in a string are oxcy; OxcyTool holds Oxcy, and KZTool does not
 *  @param {string} form @param {boolean} free */
const pattern = (form, free) => {
  if (free) return quote(form);
  const camel = /^[A-Z][^A-Z]*$/.test(form) && form.length > 1;
  return `(?<=^|[^A-Za-z]|\\\\[bnrt]${camel ? "|[a-z]" : ""})${quote(form)}(?![${camel ? "" : "A-Z"}a-z])`;
};

/** whether a text has a word of a set, spelled in any of its ways @param {Names} b */
export const finder = (b) => new RegExp([...new Map(forms(b)).entries()].sort((x, y) => y[0].length - x[0].length).map(([f, free]) => pattern(f, free)).join("|"), "g");

/** a function that writes a text with other names, in one pass, the longest name first
 *  @param {Names} from @param {Names} to @returns {(s: string) => string} */
export function renamer(from, to) {
  const a = forms(from), b = forms(to), next = new Map();
  a.forEach(([form], i) => { if (!next.has(form)) next.set(form, b[i][0]); });
  if ([...next].every(([x, y]) => x === y)) return (s) => s;
  const re = finder(from);
  return (s) => s.replace(re, (m) => next.get(m) ?? m);
}

/** the spellings of an earlier set that mean nothing today, as one pattern; "" when there are none. One that
 *  stands between dots or dashes in the domain, the look or the readout of today is passed over there
 *  @param {Names} before @param {Names} b */
export function stale(before, b) {
  const today = new Set(forms(b).map(([f]) => f)), whole = [b.domain, b.look, dotted(b.system)];
  const inside = (/** @type {string} */ f) => [...new Set(whole.flatMap((w) => w.split(new RegExp(`(?<![A-Za-z])${quote(f)}(?![A-Za-z])`)).slice(1)))].filter(Boolean).map((rest) => `(?!${quote(rest)})`).join("");
  return [...new Map(forms(before))].filter(([f]) => !today.has(f)).map(([f, free]) => pattern(f, free) + inside(f)).join("|");
}

/** the patterns of names from long ago that say nothing of today's: a name may come back, and is then allowed again
 *  @param {string[]} patterns @param {Names} b */
export const gone = (patterns, b) => patterns.filter((p) => !p.startsWith(`${b.tool}-`) && !["system", ...WORDS, "domain"].some((k) => new RegExp(p, "i").test(b[k])));

/** what is wrong with a set of names, or "" @param {any} b */
export function wrong(b) {
  if (!b || typeof b !== "object") return "not a set of names";
  for (const k of KEYS) if (typeof b[k] !== "string" || !b[k].trim()) return `"${k}" is missing or empty`;
  for (const k of WORDS) if (!/^[a-z][a-z0-9]+$/.test(b[k])) return `"${k}": "${b[k]}" must be small letters and digits, and at least two of them`;
  if (!/^[A-Za-z][A-Za-z0-9]+$/.test(b.system)) return `"system": "${b.system}" must be letters and digits`;
  if (!/^[a-z][a-z0-9-]+$/.test(b.look)) return `"look": "${b.look}" must be small letters, digits and dashes`;
  if (!/^[a-z0-9-]+(\.[a-z0-9-]+)+$/.test(b.domain)) return `"domain": "${b.domain}" is no domain`;
  for (const k of ["repository", "site_repository"]) if (!/^[\w.-]+\/[\w.-]+$/.test(b[k])) return `"${k}": "${b[k]}" is not owner/name`;
  if (!/^https:\/\/\S+[^/]$/.test(b.packages)) return `"packages": "${b.packages}" is no https address without a slash at its end`;
  const same = WORDS.find((k, i) => WORDS.slice(0, i).some((j) => b[j] === b[k]));
  return same ? `"${same}": "${b[same]}" is used twice` : "";
}
