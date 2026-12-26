// Reads many files of one git tree with one git process: starting a process for each of 1,700 files
// takes minutes where process starts are slow.
import { execFileSync } from "node:child_process";
import { dotted } from "../lib/names.mjs";

/** @param {string} dir @param {string} ref @returns {{ path: string, mode: string, size: number, body: Buffer }[]} */
export function readTree(dir, ref) {
  const git = (args, input) => execFileSync("git", ["-C", dir, ...args], { maxBuffer: 1 << 30, input });
  const rows = git(["ls-tree", "--full-tree", "-r", "-l", "-z", ref]).toString().split("\0").filter(Boolean).map((row) => {
    const [meta, path] = row.split("\t"), [mode, type, id, size] = meta.split(/\s+/);
    return { path, mode, type, id, size: +size };
  }).filter((r) => r.type === "blob");
  const out = git(["cat-file", "--batch"], rows.map((r) => r.id).join("\n") + "\n");
  let at = 0;
  return rows.map(({ path, mode, id, size }) => {
    const nl = out.indexOf(10, at), [got, , n] = out.toString("utf8", at, nl).split(" ");
    if (got !== id || +n !== size) throw new Error(`git cat-file: expected ${path}, read ${got}`);
    const body = out.subarray(nl + 1, nl + 1 + size);
    at = nl + 1 + size + 1;
    return { path, mode, size, body };
  });
}

/** the names the tree of `ref` goes by: its brand.json
 *  @param {string} dir @param {string} ref @returns {Record<string, any>} */
export function namesOf(dir, ref) {
  return JSON.parse(execFileSync("git", ["-C", dir, "show", `${ref}:brand.json`]).toString());
}

/** a function that finds a name the system's brand.json refuses, by the rules of its own check: a name with "=" counts as a
 *  whole word, any other anywhere; an address in use and the author's name are none
 *  @param {Record<string, any>} brand @returns {(text: string) => string} */
export function refused(brand) {
  const quote = (/** @type {string} */ s) => s.replace(/[\\^$.*+?()[\]{}|/]/g, "\\$&"), list = /** @type {string[]} */ (brand.former ?? []);
  const re = new RegExp(list.map((n) => (n[0] === "=" ? `(?<![a-z0-9])${quote(n.slice(1))}(?![a-z0-9])` : quote(n))).join("|") || "(?!)", "i");
  const used = new RegExp(["look", "domain", "repository", "site_repository", "apps_repository", "walls_repository"].map((k) => brand[k]).concat(dotted(brand.system)).filter(Boolean).map(quote).join("|"), "gi");
  return (text) => re.exec(text.replace(/xCy(?![a-z])/g, "").replace(used, ""))?.[0] ?? "";
}
