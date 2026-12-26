// Gives the generated files the names the site shows (lib/brand.mjs). It runs after the snapshot, the
// comparison and the facts, which read the repository under the names it has, and it is a no-op on
// files that already carry the new ones. It stops when a shown path would not lead back to its file.
import { createHash } from "node:crypto";
import { readFileSync, rmSync, writeFileSync } from "node:fs";
import { brand, brandAll, origin } from "../lib/brand.mjs";
import { namesOf, refused } from "./git.mjs";

const [DIR, REF = "origin/main"] = process.argv.slice(2);
const OUT = "public/explorer", json = (f) => JSON.parse(readFileSync(f, "utf8"));

const index = json(`${OUT}/repo.json`);
const lost = index.files.map((f) => f[0]).filter((p) => { const real = origin(brand(p)); return real !== p && brand(real) !== p; });
const back = index.files.map((f) => f[0]).filter((p) => brand(p) !== p && origin(brand(p)) !== p);
if (lost.length || back.length) { console.error(`brand: these paths do not lead back to their file: ${[...lost, ...back].slice(0, 12).join(", ")}`); process.exit(1); }

const chunks = index.chunks.map((name, n) => {
  const body = JSON.stringify(Object.fromEntries(Object.entries(json(`${OUT}/${name}`)).map(([p, text]) => [brand(p), brand(text)])));
  const to = `repo-${n}.${createHash("sha256").update(body).digest("hex").slice(0, 10)}.json`;
  if (to !== name) rmSync(`${OUT}/${name}`);
  writeFileSync(`${OUT}/${to}`, body);
  return to;
});
const files = index.files.map(([p, size, lines, text, kind]) => [brand(p), size, lines, typeof text === "string" ? brand(text) : text, kind]);
files.sort((a, b) => (a[0] < b[0] ? -1 : a[0] > b[0] ? 1 : 0));
if (new Set(files.map((f) => f[0])).size !== files.length) { console.error("brand: two files got one name"); process.exit(1); }
writeFileSync(`${OUT}/repo.json`, JSON.stringify({ ...index, repos: brandAll(index.repos), chunks, files }));
for (const f of ["lib/data/facts.json", "lib/data/compare-full.json"]) writeFileSync(f, JSON.stringify(brandAll(json(f)), null, 1) + "\n");
// a name the system's own check refuses must not reach a page; an address keeps the path its repository has
if (DIR) {
  const found = refused(namesOf(DIR, REF));
  const left = ["lib/data/facts.json", "lib/data/compare-full.json", ...["repo.json", ...chunks].map((f) => `${OUT}/${f}`)].flatMap((f) => { const name = found(readFileSync(f, "utf8").replace(/(?<=\/(?:blob|tree)\/)[^"\s)]+/g, "")); return name ? [`${f}: ${name}`] : []; });
  if (left.length) { console.error(`brand: a refused name is left\n${left.join("\n")}`); process.exit(1); }
}
console.log(`brand: ${files.length} paths, ${files.filter(([p]) => origin(p) !== p).length} of them renamed, every one leads back`);
