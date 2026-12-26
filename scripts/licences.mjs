// The licence texts a visitor can read beside what they cover, as public/licenses/*.txt.
//   node scripts/licences.mjs [checkout] [ref]
// `texts` copies those of the tree (lib/data/licences.json: name here, what a link says, path there); the sync calls it,
// because the site shows the tree's files, documents and changes. `notices` writes those of the npm packages whose code
// reaches a browser; the build calls it. Both write what they read, letter for letter, and stop when a text is missing.
import { execFileSync } from "node:child_process";
import { mkdirSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import FILES from "../lib/data/licences.json" with { type: "json" };
import { origin } from "../lib/brand.mjs";

const OUT = "public/licenses";
/** what Next puts into a page: the packages by themselves, and those it carries inside itself */
const PACKAGES = ["next", "react", "react-dom", "scheduler", "styled-jsx", "@swc/helpers"];
const INSIDE = ["react", "react-dom", "react-server-dom-turbopack", "scheduler", "web-vitals", "process", "buffer"];

export function texts(dir, ref) {
  mkdirSync(OUT, { recursive: true });
  for (const [name, , path] of FILES) writeFileSync(`${OUT}/${name}`, execFileSync("git", ["-C", dir, "show", `${ref}:${origin(path)}`]));
  if (!/END OF TERMS AND CONDITIONS/.test(readFileSync(`${OUT}/GPL-3.0.txt`, "utf8"))) throw new Error("licences: the text of the GPL is not whole");
  console.log(`licences: ${FILES.length} texts of the tree`);
}

export function notices() {
  const block = (dir, name) => {
    const texts = readdirSync(dir).filter((f) => /^(licen[cs]e|notice|copying)/i.test(f)).sort();
    if (!texts.length) throw new Error(`licences: ${dir} has no licence text`);
    const { version, license } = JSON.parse(readFileSync(`${dir}/package.json`, "utf8"));
    return `${"=".repeat(78)}\n${name}${version ? ` ${version}` : ""}${license ? ` (${license})` : ""}\n${"=".repeat(78)}\n\n${texts.map((f) => readFileSync(`${dir}/${f}`, "utf8").trim()).join("\n\n")}\n`;
  };
  const all = [...PACKAGES.map((n) => block(`node_modules/${n}`, n)), ...INSIDE.map((n) => block(`node_modules/next/dist/compiled/${n}`, `${n}, inside next`))];
  mkdirSync(OUT, { recursive: true });
  writeFileSync(`${OUT}/THIRD-PARTY-NOTICES.txt`, `The code this site sends to a browser contains parts of these packages.\n\n${all.join("\n")}`);
  console.log(`licences: notices of ${all.length} packages`);
}

if (import.meta.filename === process.argv[1]) { texts(process.argv[2] || ".cache/xcyos", process.argv[3] || "origin/main"); notices(); }
