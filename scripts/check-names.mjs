#!/usr/bin/env node
// Fails when a tracked file, or its path, carries a name that the system's own brand.json refuses. The list is read from
// the clone the sync leaves in .cache/xcyos, or from XCYOS_DIR; without either there is nothing to compare with, and
// the check says so and ends with 3. Files that must keep such a word are in .names-allow, one path or glob a line.
import { execFileSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { matchesGlob } from "node:path";
import { namesOf, refused } from "./git.mjs";

process.chdir(new URL("..", import.meta.url).pathname);
const dir = process.env.XCYOS_DIR || ".cache/xcyos", ref = process.env.XCYOS_DIR ? "HEAD" : "origin/main";
if (!existsSync(dir)) { console.error(`check-names: skipped, ${dir} is not there; npm run sync makes it, or set XCYOS_DIR`); process.exit(3); }
const found = refused(namesOf(dir, ref));
const allow = readFileSync(".names-allow", "utf8").split("\n").map((l) => l.replace(/#.*/, "").trim()).filter(Boolean);
const bad = [];
let n = 0;
for (const path of execFileSync("git", ["ls-files", "-z"], { encoding: "utf8" }).split("\0")) {
  if (!path || !existsSync(path)) continue;
  if (found(path)) bad.push(path);
  if (allow.some((glob) => matchesGlob(path, glob))) continue;
  const body = readFileSync(path);
  if (body.subarray(0, 8000).includes(0)) continue;
  n++;
  const text = body.toString("utf8");
  if (found(text)) for (const [i, line] of text.split("\n").entries()) { const name = found(line); if (name) bad.push(`${path}:${i + 1}: ${name}`); }
}
if (bad.length) { console.error(`check-names: ${bad.length} refused names\n${bad.slice(0, 40).join("\n")}`); process.exit(1); }
console.log(`check-names: ${n} files carry none of the refused names`);
