// A diff as the site shows it: without retired parts, with names and addresses treated like everything else.
import { brand, names } from "./brand.mjs";
import { FORMER, RETIRED, clean } from "./mask.mjs";
import { shownPath } from "./shown.mjs";

export const DIFF_MAX = 400_000;
const KEPT = names.open ? "(not shown here: open the commit on GitHub)" : "(not shown here)";

/** @param {string} text what git or GitHub says @returns {{ text: string, left: number }} left: files that are not told */
export function tellDiff(text) {
  const all = text.split(/^(?=diff --git )/m).filter((f) => f.startsWith("diff --git ")), files = all.filter((f) => { const head = f.split("\n", 1)[0]; return !RETIRED.test(head) && shownPath(brand(head.replace(/^.* b\//, ""))); });
  return { left: all.length - files.length, text: files.map((f) => (FORMER.test(f) || RETIRED.test(f) ? `${brand(f.split("\n", 1)[0])}\n${KEPT}\n` : brand(f.split("\n").map(clean).join("\n"), false))).join("") };
}
