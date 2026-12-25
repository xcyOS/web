#!/usr/bin/env node
// Writes lib/data/compare-full.json, the expanded comparison, from the "In detail" section of
// docs/xcyos/COMPARE.md of xcyOS, so the site and the document cannot drift apart. Run by
// `npm run snapshot`, which finds the checkout the same way (XCYOS_REPOS). It fails on a table
// whose shape it does not know instead of dropping a row.
import { execFileSync } from "node:child_process";
import { writeFileSync } from "node:fs";
import { SOURCE, origin } from "../lib/brand.mjs";

const DOC = origin("docs/xcyos/COMPARE.md");
const BLOB = `${SOURCE}/blob/main/`;
const dir = (process.env.XCYOS_REPOS || "xcyOS=../xcyOS").split(",").map((s) => s.split("=")).find(([n]) => n === "xcyOS")?.[1];
if (!dir) throw new Error("compare: XCYOS_REPOS names no xcyOS checkout");

// from the commit, not the work tree: the build's own clone has none
const section = execFileSync("git", ["-C", dir, "show", `${process.argv[2] || "origin/main"}:${DOC}`], { encoding: "utf8" }).match(/^## In detail\n([\s\S]*?)(?=^## )/m)?.[1];
if (!section) throw new Error(`compare: ${DOC} has no "In detail" section`);

const cells = (line) => line.split("|").slice(1, -1).map((c) => c.trim());
const absolute = (url) => (/^https:/.test(url) ? url : new URL(url, BLOB + DOC).href);

const [, ...parts] = section.split(/^### /m);
let heads;
const groups = parts.map((part) => {
  const title = part.slice(0, part.indexOf("\n"));
  const paragraphs = part.slice(title.length).trim().split(/\n{2,}/);
  const table = paragraphs.filter((p) => p.startsWith("|"));
  if (table.length !== 1) throw new Error(`compare: "${title}" has ${table.length} tables`);
  const [head, , ...rows] = table[0].split("\n").map(cells);
  heads ??= head.slice(1);
  if (head.slice(1).join() !== heads.join()) throw new Error(`compare: "${title}" has other columns`);
  for (const r of rows) if (r.length !== heads.length + 1 || r.includes("")) throw new Error(`compare: "${title}" has an incomplete row: ${r[0]}`);

  const from = paragraphs.find((p) => p.startsWith("Read from:"));
  const sources = from ? [...from.matchAll(/\[([^\]]+)\]\(([^)]+)\)/g)].map(([, name, url]) => [name, absolute(url)]) : [];
  if (from && sources.map(([name]) => name).join() !== heads.join()) throw new Error(`compare: "${title}" does not name one source per project`);
  const note = paragraphs.filter((p) => p !== table[0] && p !== from).map((p) => p.replace(/\s+/g, " ")).join(" ");
  return { title, rows, note, sources };
});

writeFileSync("lib/data/compare-full.json", JSON.stringify({ heads, groups }, null, 1) + "\n");
console.log(`compare-full.json: ${groups.length} groups, ${groups.reduce((n, g) => n + g.rows.length, 0)} rows, ${heads.length} projects`);
