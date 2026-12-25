// The changes of the commits a visitor may read, while GitHub cannot be asked for them: public/diffs/<sha>.diff,
// made from the clone. With an open repository there are none, and /api/commit fetches each diff when it is opened.
//   node scripts/diffs.mjs [checkout] [ref]
import { execFileSync } from "node:child_process";
import { mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { names } from "../lib/brand.mjs";
import { tellDiff } from "../lib/diff.mjs";
import { newest } from "../lib/shown.mjs";

const DIR = process.argv[2] || ".cache/xcyos", OUT = "public/diffs", MAX = 150_000;
rmSync(OUT, { recursive: true, force: true });
if (!names.open) {
  mkdirSync(OUT, { recursive: true });
  const { commits } = JSON.parse(readFileSync("lib/data/facts.json", "utf8"));
  let bytes = 0;
  for (const { sha } of commits.slice(0, newest(commits.length))) {
    const { text, left } = tellDiff(execFileSync("git", ["-C", DIR, "show", "--format=", "--no-color", "-M", sha], { maxBuffer: 1 << 28, encoding: "utf8" }));
    // whole files up to the limit; the first line says how many are missing, and why
    let body = "", cut = 0;
    for (const f of text.split(/^(?=diff --git )/m)) if (body.length + f.length > MAX) cut++; else body += f;
    writeFileSync(`${OUT}/${sha}.diff`, `left ${left} cut ${cut}\n${body}`);
    bytes += body.length;
  }
  console.log(`diffs: ${newest(commits.length)} of ${commits.length} commits, ${Math.round(bytes / 1024)} KB`);
}
