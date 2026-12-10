// Data model and pure helpers of the source explorer: the index format written by
// scripts/snapshot.mjs, the tree, fuzzy filtering and the one-regex-per-language colouring.
import { esc } from "./dom";

/** one mirrored repository, as recorded in the index */
export interface RepoInfo { name: string; root: string; sha: string; date: string; subject: string; commits: number; files: number }
/** [path, size, lines, preview | chunk number | null, kind]; kind 0 = inline preview, 1 = symlink, 2 = preview in chunk */
export type RawFile = [string, number, number, string | number | null, 0 | 1 | 2];
export interface RepoIndex { repos: RepoInfo[]; ref: string; date: string; readme: string; chunks: string[]; files: RawFile[] }

export type Lang = readonly [name: string, cls: string];
export interface FileNode { path: string; name: string; size: number; lines: number; preview: string | null | undefined; chunk: number | null; link: boolean; lang: Lang; dir?: false }
export interface DirNode { path: string; name: string; kids: (DirNode | FileNode)[]; files: number; lines: number; dir: true }
export type Row = { d: DirNode; depth: number } | { f: FileNode; depth: number; flat?: boolean };

const LANG: Record<string, Lang> = {
  rs: ["rust", "rs"], toml: ["toml", "cf"], md: ["markdown", "md"], conf: ["config", "cf"], cfg: ["config", "cf"], ini: ["config", "cf"], example: ["config", "cf"],
  json: ["json", "cf"], kdl: ["kdl", "kd"], lua: ["lua", "lu"], sh: ["shell", "sh"], patch: ["patch", "pa"], tpl: ["template", "sh"], desktop: ["desktop entry", "cf"],
  txt: ["text", "tx"], csv: ["csv", "tx"], rules: ["udev rules", "sh"], env: ["shell", "sh"], svg: ["svg", "tx"],
};
const langOf = (p: string): Lang => {
  const b = p.split("/").pop()!;
  if (b === "template" || b === "Makefile" || b === "run" || b === "finish" || /^(INSTALL|REMOVE)$/.test(b)) return ["shell", "sh"];
  const m = b.match(/\.([a-z0-9]+)$/i);
  return (m && LANG[m[1].toLowerCase()]) || ["text", "tx"];
};
export const kb = (n: number) => (n < 1024 ? n + " B" : (n / 1024).toFixed(n < 10240 ? 1 : 0) + " KB");

export interface Model { index: RepoIndex; files: FileNode[]; byPath: Map<string, FileNode>; tree: DirNode; langs: { k: string; c: string; lines: number; n: number }[]; total: number }

export function buildModel(index: RepoIndex): Model {
  const files: FileNode[] = index.files.map(([path, size, lines, preview, kind]) => ({
    path, name: path.split("/").pop()!, size, lines,
    preview: kind === 2 ? undefined : (preview as string | null), chunk: kind === 2 ? (preview as number) : null,
    link: kind === 1, lang: kind === 1 ? ["link", "tx"] : langOf(path),
  }));
  const dirs = new Map<string, DirNode>([["", { path: "", name: "", kids: [], files: 0, lines: 0, dir: true }]]);
  const dir = (p: string): DirNode => {
    const have = dirs.get(p);
    if (have) return have;
    const i = p.lastIndexOf("/"), parent = dir(i < 0 ? "" : p.slice(0, i));
    const d: DirNode = { path: p, name: p.slice(i + 1), kids: [], files: 0, lines: 0, dir: true };
    dirs.set(p, d); parent.kids.push(d); return d;
  };
  for (const f of files) {
    const i = f.path.lastIndexOf("/"), d = dir(i < 0 ? "" : f.path.slice(0, i));
    d.kids.push(f);
    for (let p = d; ; ) { p.files++; p.lines += f.lines; if (!p.path) break; const j = p.path.lastIndexOf("/"); p = dirs.get(j < 0 ? "" : p.path.slice(0, j))!; }
  }
  for (const d of dirs.values()) d.kids.sort((a, b) => (!!a.dir === !!b.dir ? a.name.localeCompare(b.name) : a.dir ? -1 : 1));
  const by = new Map<string, { k: string; c: string; lines: number; n: number }>();
  for (const f of files) { const k = f.lang[0]; const v = by.get(k) || { k, c: f.lang[1], lines: 0, n: 0 }; v.lines += f.lines; v.n++; by.set(k, v); }
  const langs = [...by.values()].sort((a, b) => b.lines - a.lines);
  return { index, files, byPath: new Map(files.map((f) => [f.path, f])), tree: dirs.get("")!, langs, total: langs.reduce((a, b) => a + b.lines, 0) };
}

/** subsequence match; lower is better, null = none */
function fuzzy(s: string, qs: string) {
  let i = 0, gaps = 0, last = -1;
  for (const ch of qs) { const j = s.indexOf(ch, i); if (j < 0) return null; if (last >= 0) gaps += j - last - 1; last = j; i = j + 1; }
  return gaps + (s.includes(qs) ? -50 : 0) + s.length * 0.01;
}

/** the visible rows, in order: the open tree, or a flat ranked list while a filter is set */
export function visibleRows(m: Model, open: ReadonlySet<string>, qs: string, lang: string): Row[] {
  const out: Row[] = [];
  if (qs || lang) {
    const scored: { f: FileNode; s: number }[] = [];
    for (const f of m.files) {
      if (lang && f.lang[0] !== lang) continue;
      let s = 0;
      if (qs) { const v = fuzzy(f.path.toLowerCase(), qs); if (v === null) continue; s = v; }
      scored.push({ f, s });
    }
    scored.sort((a, b) => a.s - b.s || a.f.path.localeCompare(b.f.path));
    return scored.slice(0, 120).map(({ f }) => ({ f, depth: 0, flat: true }));
  }
  (function walk(d: DirNode, depth: number) {
    for (const k of d.kids) { out.push(k.dir ? { d: k, depth } : { f: k, depth }); if (k.dir && open.has(k.path)) walk(k, depth + 1); }
  })(m.tree, 0);
  return out;
}

// ---- syntax colouring: one regex per language, tokens escaped one by one ----
const KW: Record<string, string> = {
  rs: "fn|let|mut|pub|use|mod|struct|enum|impl|match|if|else|for|while|loop|return|const|static|trait|where|as|in|ref|self|Self|crate|super|type|unsafe|move|dyn|break|continue|Some|None|Ok|Err|true|false",
  sh: "if|then|else|elif|fi|for|do|done|case|esac|while|function|export|local|return|in|vopt_if|vopt_bool",
  lu: "local|function|end|if|then|else|elseif|return|for|do|in|nil|true|false|and|or|not",
  kd: "true|false|null",
};
const COMMENT: Record<string, string> = { rs: "//.*", kd: "//.*", lu: "--.*", sh: "#.*", cf: "[#;].*", tx: "(?!)", md: "(?!)", pa: "(?!)" };
const RX: Record<string, RegExp> = {};
const rx = (k: string) => (RX[k] ||= new RegExp(`(${COMMENT[k]})|("(?:[^"\\\\]|\\\\.)*"|'(?:[^'\\\\]|\\\\.)*')|(${KW[k] ? `\\b(?:${KW[k]})\\b` : "(?!)"})|(\\b\\d[\\d_.]*\\b)|(\\$\\{[^}]*\\}|\\$\\w+|#\\[[^\\]]*\\]|\\b[A-Z][A-Z0-9_]{2,}\\b)`, "g"));

function hl(line: string, k: string) {
  if (k === "pa") { const c = line[0] === "+" ? "ad" : line[0] === "-" ? "rm" : line.startsWith("@@") ? "kw" : ""; return c ? `<span class=t-${c}>${esc(line)}</span>` : esc(line); }
  if (k === "md") {
    if (/^#{1,6}\s/.test(line)) return `<span class=t-kw>${esc(line)}</span>`;
    return esc(line).replace(/`([^`]+)`/g, "<span class=t-st>`$1`</span>").replace(/\*\*([^*]+)\*\*/g, "<b>$1</b>");
  }
  if (k === "cf" && /^\s*\[[^\]]+\]\s*$/.test(line)) return `<span class=t-kw>${esc(line)}</span>`;
  if (k === "tx") return esc(line);
  const re = rx(k); re.lastIndex = 0;
  let out = "", i = 0, m: RegExpExecArray | null;
  while ((m = re.exec(line))) {
    if (!m[0]) { re.lastIndex++; continue; }
    out += esc(line.slice(i, m.index));
    const c = m[1] ? "cm" : m[2] ? "st" : m[3] ? "kw" : m[4] ? "nu" : "vr";
    out += `<span class=t-${c}>${esc(m[0])}</span>`; i = m.index + m[0].length;
  }
  return out + esc(line.slice(i));
}

/** the preview of a file as HTML: numbered, coloured lines, and a note when the file is longer */
export function previewHtml(f: FileNode, text: string) {
  const pv = text.split("\n"), w = String(pv.length).length;
  return pv.map((l, i) => `<span class=ln>${String(i + 1).padStart(w)}</span>${hl(l, f.lang[1]) || " "}`).join("\n") +
    (f.lines > pv.length ? `\n<span class=ln>${"".padStart(w)}</span><span class=t-cm>… ${(f.lines - pv.length).toLocaleString("en")} more lines in the repository</span>` : "");
}
