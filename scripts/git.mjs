// Reads many files of one git tree with one git process: starting a process for each of 1,700 files
// takes minutes where process starts are slow.
import { execFileSync } from "node:child_process";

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

/** the names the tree of `ref` goes by: its brand.json, or null in a tree from before it had one
 *  @param {string} dir @param {string} ref @returns {Record<string, string> | null} */
export function namesOf(dir, ref) {
  if (!execFileSync("git", ["-C", dir, "ls-tree", "--name-only", ref, "brand.json"]).toString().trim()) return null;
  return JSON.parse(execFileSync("git", ["-C", dir, "show", `${ref}:brand.json`]).toString());
}
