// Lists made from the facts, each written as one HTML string (nothing in them needs React).
import { esc, link, rich, table } from "./kit";
import { facts, num, type Table } from "@/lib/facts";
import { OPEN } from "@/lib/links";
import { blob, tree } from "@/lib/tree";

const slug = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, "-");
const count = <T,>(rows: readonly T[], key: (r: T) => string) => rows.reduce((m, r) => m.set(key(r), (m.get(key(r)) ?? 0) + 1), new Map<string, number>());
/** chips for Finder: each kind with how many rows it has, in the order given or found */
export const chipsOf = <T,>(rows: readonly T[], key: (r: T) => string, names: Record<string, string> = {}, order?: readonly string[]) => {
  const n = count(rows, key);
  return (order ?? [...n.keys()]).filter((k) => n.has(k)).map((k) => [k, names[k] ?? k, n.get(k)!] as const);
};
const kbd = (s: string) => rich(s).replace(/<code>([^<]+)<\/code>/g, (_, k: string) => k.split(/(?<=[^+])\+(?=.)/).map((x) => `<span class="kbd">${x}</span>`).join("+"));

/** a table of the repository's documents, as it stands there; `keys` draws the first column as keys */
export const docTable = (t: Table, keys = false) => table(t.head, t.rows.map((r) => r.map((c, i) => (keys && i === 0 ? kbd(c) : rich(c)))), keys ? "keys" : "");

const groups = <T,>(rows: readonly T[], key: (r: T) => string) => { const m = new Map<string, T[]>(); for (const r of rows) m.set(key(r), [...(m.get(key(r)) ?? []), r]); return m; };
const block = (title: string, n: number, body: string) => `<div data-g><h3 class="grp" id="${slug(title)}">${esc(title)} <span>${n}</span></h3><ul class="lst">${body}</ul></div>`;

const SECTION = (s: string) => s.replace(/\s*\(.*$/, "").toLowerCase();
export const commandList = () => [...groups(facts.commands, (c) => c.s)].map(([s, cs]) => block(SECTION(s), cs.length, cs.map((c) =>
  `<li data-q data-k="${c.k}"><b>oxcy ${esc(c.c)}</b><span>${rich(c.w)}${c.sub.length ? `<br><small>${c.sub.map((x) => esc(x.c)).join(" · ")}</small>` : ""}</span><em class="k-${c.k}">${c.k}</em></li>`).join(""))).join("");

export const gateList = () => [...groups(facts.gates, (g) => g.area)].map(([a, gs]) => block(a, gs.length, gs.map((g) =>
  `<li data-q data-k="${g.area}"><b>${esc(g.id)}</b><span>${rich(g.w)}</span><em>${g.area}</em></li>`).join(""))).join("");

/** every gate as one cell, a row for each area: the wall is as large as the list is long */
export const gateWall = () => `<div class="wall">${[...groups(facts.gates, (g) => g.area)].toSorted((a, b) => b[1].length - a[1].length).map(([a, gs]) =>
  `<div><span>${esc(a)}</span><p>${gs.map((g) => `<i title="${esc(g.id)}: ${esc(g.w.replace(/`/g, ""))}"></i>`).join("")}</p><b>${gs.length}</b></div>`).join("")}</div>`;

export const adrList = () => `<ul class="lst">${facts.adrs.toReversed().map((a) =>
  `<li data-q><b>${link(OPEN ? blob("docs/DECISIONS.md", a.l) : `/wiki/${a.id.toLowerCase()}`, a.id, "")}</b><span>${rich(a.t)}</span><em>${esc(a.d)}</em></li>`).join("")}</ul>`;

export const patchList = () => `<ul class="lst">${facts.patches.toSorted((a, b) => "tds".indexOf(a.v[0]) - "tds".indexOf(b.v[0])).map((p) =>
  `<li data-q data-k="${p.v}"><b>${esc(p.p)}</b><span>${rich(p.w)}</span><em class="k-${p.v}">${p.v}</em></li>`).join("")}</ul>`;

export const policyList = () => facts.policy.map((g) => block(g.g, g.items.length, g.items.map((i) =>
  `<li data-q data-k="${i.v === "y" || i.v === "m" || i.v === "n" ? i.v : "v"}"><b>${esc(i.s)}</b><span>${rich(i.w)}</span><em class="k-${i.v}">${esc(i.v)}</em></li>`).join(""))).join("");

export const configList = () => facts.config.map((c) =>
  `<details class="xp" data-g><summary><b>${esc(c.s)}</b><span>${esc(c.keys.slice(0, 4).map((k) => k.k).join(", "))}${c.keys.length > 4 ? "…" : ""}</span><em>${c.keys.length} ${c.keys.length === 1 ? "option" : "options"}</em></summary><ul class="lst">${c.keys.map((k) =>
    `<li data-q><b>${esc(k.k)}</b><span>${rich(k.w)}</span><em>${esc(k.d.length > 34 ? k.d.slice(0, 33) + "…" : k.d)}</em></li>`).join("")}</ul></details>`).join("");

export const cliList = () => `<ul class="lst">${facts.cli.map((c) => `<li data-q><b>${esc(c.c)}</b><span>${c.w === c.c ? "" : rich(c.w)}</span></li>`).join("")}</ul>`;

/** what a file's first comment says, without the path it opens with */
const about = (w: string) => { const s = w.replace(/^xcyOS:?\s+/i, "").replace(/^\S+\.(conf|rules|toml|list)\s*(—|--|-)+\s*/, "").replace(/\s*\([^)]*parity[^)]*\):?/i, ":").trim(); return s ? s[0].toUpperCase() + s.slice(1) : ""; };
export const defaultsList = () => `<ul class="lst">${facts.defaults.map((d) => `<li data-q><b>${link(blob(d.p), d.f, "")}</b><span>${rich(about(d.w))}</span></li>`).join("")}</ul>`;

export const imageList = () => facts.image.map((g) => block(g.g.replace(/\s*\(.*$/, ""), g.p.length, g.p.map((p) =>
  `<li data-q data-k="${p.own ? "own" : "void"}"><b>${esc(p.n)}</b><span>${rich(p.w)}</span><em class="${p.own ? "k-y" : ""}">${p.own ? "this tree" : "void"}</em></li>`).join(""))).join("");

export const crateList = (at: string) => table(["crate", "what it holds", "uses", "lines"], facts.crates.filter((c) => c.at.startsWith(at)).toSorted((a, b) => b.n - a.n).map((c) =>
  [link(tree(c.at), c.name), rich(c.w.replace(/^oxcy(-\w+)? (engine|— )/, (m) => (m.endsWith("engine") ? "the engine behind " + c.name.replace("oxcy-", "oxcy ") : ""))), String(c.deps.length || "none"), `<span class="n">${num(c.n)}</span>`]));

export const templateList = () => table(["template", "what it builds", "version", "licence"], facts.templates.map((t) =>
  [link(blob(t.p), t.n), esc(t.w), `<span class="n">${esc(t.v)}_${t.r}</span>`, esc(t.l)]));
