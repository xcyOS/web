// Reads the documents of the wiki out of a clone of the repository into content/wiki/repo.json, which
// is committed: a build that cannot reach GitHub makes the wiki from it (scripts/wiki.mjs). Each text
// goes through the same rules as everything else the site shows: lib/mask.mjs hides addresses and
// local paths, lib/brand.mjs gives the names, and a passage about a part that was retired is left out.
// Where that happened the text says so, and the article links to the whole document.
import { execFileSync } from "node:child_process";
import { readFileSync, writeFileSync } from "node:fs";
import { Marked } from "marked";
import { brand, former, origin } from "../../lib/brand.mjs";
import { RETIRED, clean } from "../../lib/mask.mjs";
import { DECISIONS, DOCS, GLOSSARY, SHELL_ADRS, TRANSLATED } from "./docs.mjs";

export const BUNDLE = "content/wiki/repo.json";
const OUT = new RegExp(`${RETIRED.source}|odyssey|teardown`, "i"), CUT = "\n\n%%cut%%\n\n";
const lexer = new Marked({ gfm: true });

/** the text without what names a retired part: the smallest whole thing around the name goes, that is
 *  a line of code, a table row, a list item, a paragraph, or the section when its heading has the name */
export function sift(md) {
  let cut = 0, all = 0, skip = 0, last = "";
  const out = [];
  const drop = () => { cut++; if (last !== CUT) out.push(CUT); last = CUT; };
  const keep = (s) => { if (s.trim()) last = s; out.push(s); };
  for (const t of lexer.lexer(md)) {
    if (t.type === "space") { out.push(t.raw); continue; }
    all++;
    if (t.type === "heading") {
      if (skip && t.depth > skip) { cut++; continue; }
      skip = 0;
      if (OUT.test(t.raw)) { skip = t.depth; drop(); } else keep(t.raw);
    } else if (skip) cut++;
    else if (!OUT.test(t.raw)) keep(t.raw);
    else if (t.type === "code") { const left = t.raw.split("\n").filter((l) => !OUT.test(l)); if (left.length > 3) { cut++; keep(left.join("\n")); } else drop(); }
    else if (t.type === "table") { const left = t.raw.split("\n").filter((l) => !OUT.test(l)); if (left.filter(Boolean).length > 2 && !OUT.test(t.raw.split("\n")[0])) { cut++; keep(left.join("\n") + "\n\n"); } else drop(); }
    else if (t.type === "list" && t.items.some((i) => !OUT.test(i.raw))) { cut++; keep(t.items.filter((i) => !OUT.test(i.raw)).map((i) => i.raw.replace(/\n*$/, "\n")).join("") + "\n"); }
    else drop();
  }
  return { md: out.join("").replace(/(?:%%cut%%\s*){2,}/g, "%%cut%%\n\n").trim() + "\n", cut, all };
}

/** @param {string} dir a clone of the repository @param {string} [ref] */
export function collect(dir, ref = "origin/main") {
  const git = (...args) => execFileSync("git", ["-C", dir, ...args], { maxBuffer: 1 << 28 }).toString();
  const at = (rev, path) => { try { return git("show", `${rev}:${path}`); } catch { return null; } };
  const facts = JSON.parse(readFileSync("lib/data/facts.json", "utf8")), subject = new Map(facts.commits.map((c) => [c.sha, c.subject]));
  const text = (raw) => { const { md, cut, all } = sift(raw.split("\n").map(clean).join("\n")); return { md: brand(md), cut, all }; };
  /** the commits that changed a file, newest first: [sha, date, subject, lines added, lines removed] */
  const history = (path) => git("log", "--format=\x01%H\x02%cI", "--numstat", ref, "--", ...new Set([path, ...former(path)])).split("\x01").slice(1).map((r) => {
    const [head, rest = ""] = r.split("\n\n"), [sha, date] = head.trim().split("\x02"), [add, del] = rest.trim().split("\t");
    return [sha, date, subject.get(sha) ?? "(subject not shown)", +add || 0, +del || 0];
  });
  const real = (shown) => {
    const p = [origin(shown), shown].find((x) => at(ref, x) !== null);
    if (!p) throw new Error(`wiki: ${shown} is not in the repository; correct scripts/wiki/docs.mjs`);
    return p;
  };
  const doc = (path) => { const p = real(path); return { path, ...text(at(ref, p)), log: history(p) }; };

  const docs = Object.fromEntries([...DOCS.map(([slug, , path]) => [slug, doc(path)]), ...TRANSLATED.map(([slug, lang, , path]) => [`${slug}-${lang}`, doc(path)]), ["glossary", doc(GLOSSARY)]]);

  // one article a decision, each with the commits that changed its own section
  const log = real(DECISIONS), cutUp = (whole) => Object.fromEntries((whole ?? "").split(/^(?=## ADR-)/m).slice(1).map((s) => [/^## (ADR-\w+)/.exec(s)[1], s.trim()]));
  const now = cutUp(at(ref, log)), changes = history(log), then = changes.map(([sha]) => cutUp(at(sha, log)));
  const lines = (s) => new Set((s ?? "").split("\n"));
  const adrs = [], left = [];
  for (const [id, raw] of Object.entries(now)) {
    const [, title] = /^## ADR-\w+\s*[—–:-]+\s*(.*)$/m.exec(raw), body = raw.replace(/^.*\n?/, ""), t = text(body);
    if (OUT.test(title) || t.cut > t.all * 0.4 || !t.md.trim()) { left.push(id); continue; }
    adrs.push({
      id, title: brand(clean(title)), md: t.md, cut: t.cut, line: at(ref, log).slice(0, at(ref, log).indexOf(raw)).split("\n").length,
      log: changes.flatMap(([sha, date, s], i) => {
        const a = lines(then[i][id]), b = lines(then[i + 1]?.[id]), add = [...a].filter((l) => !b.has(l)).length, del = [...b].filter((l) => !a.has(l)).length;
        return add || del ? [[sha, date, s, add, del]] : [];
      }),
    });
  }
  for (const p of git("ls-tree", "--name-only", ref, `${origin(SHELL_ADRS)}`).split("\n").filter((x) => /\/\d{4}-.*\.md$/.test(x))) {
    const raw = at(ref, p), n = /(\d{4})-/.exec(p)[1], title = /^# (?:ADR[- ]?)?(?:\d+[.:]?)?\s*[—–:-]*\s*(.*)$/m.exec(raw)?.[1] ?? "", t = text(raw.replace(/^# .*\n/m, ""));
    if (OUT.test(title) || t.cut > t.all * 0.4) { left.push(`shell ${n}`); continue; }
    adrs.push({ id: `Shell ADR-${n}`, title: brand(clean(title)), md: t.md, cut: t.cut, path: brand(p), log: history(p) });
  }

  // the tool's own tables of known failures and of steps, as they stand in its source
  const src = (f) => at(ref, origin(`tools/crates/oxcy-common/src/${f}`)) ?? "";
  const str = '"((?:[^"\\\\]|\\\\.)*)"', un = (s) => s.replace(/\\\n\s*/g, "").replace(/\\(.)/g, "$1"), list = (s) => [...s.matchAll(new RegExp(str, "g"))].map((m) => un(m[1]));
  const fields = (block, names) => Object.fromEntries(names.map((n) => { const m = new RegExp(`\\b${n}:\\s*(?:${str}|&\\[([\\s\\S]*?)\\n?\\s*\\],)`).exec(block); return [n, m ? (m[1] !== undefined ? un(m[1]) : list(m[2])) : ""]; }));
  const table = (file, type, names) => src(file).split(new RegExp(`^    ${type} \\{$`, "m")).slice(1).map((b) => fields(b.split(/^    \},$/m)[0], names)).filter((x) => x[names[0]] && !OUT.test(JSON.stringify(x))).map((x) => JSON.parse(brand(clean(JSON.stringify(x)))));
  const hints = table("incident.rs", "Hint", ["id", "signature", "cause", "remedy"]), steps = table("playbook.rs", "Step", ["scope", "id", "what", "needs", "logs", "rerun", "check"]);

  const files = git("ls-tree", "-r", "--name-only", ref).split("\n").filter(Boolean).map(brand).filter((p) => !OUT.test(p));
  const out = { sha: facts.sha, date: facts.date, docs, adrs, left, hints, steps, files };
  const OLD = /.{0,30}(?:[uµμ]11\/\/|v[øo]1[dđ]|nullwm|nullvoid|null-void).{0,30}/giu, old = JSON.stringify(out).match(OLD) ?? [];
  if (old.length) throw new Error(`wiki: an old name is left ${old.length} times\n${old.slice(0, 8).join("\n")}`);
  const bad = JSON.stringify({ ...out, left: [] }).match(new RegExp(`.{0,40}(?:${OUT.source}).{0,30}`, "gi")) ?? [];
  if (bad.length) throw new Error(`wiki: a retired name is left ${bad.length} times\n${bad.slice(0, 8).join("\n")}`);
  writeFileSync(BUNDLE, JSON.stringify(out, null, 1) + "\n");
  console.log(`wiki: ${Object.keys(docs).length} documents, ${adrs.length} decisions (${left.length} about retired parts stay in the repository), ${hints.length} known failures, ${steps.length} steps`);
}
if (import.meta.filename === process.argv[1]) collect(process.argv[2] ?? ".cache/xcyos", process.argv[3]);
