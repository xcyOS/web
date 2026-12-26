// Makes the wiki out of content/wiki: the guides written for it (*.md) and what the repository gave
// (repo.json, scripts/wiki/collect.mjs), plus the lists of scripts/wiki/made.mjs. It writes
//   .wiki/index.json         what the pages need to know about every article
//   .wiki/pages/<slug>.json  one article: its HTML, contents, history, and who links to it
//   public/wikidata/         what a reader fetches: titles with a first sentence, the full text for the
//                            search, and the source of each article
// None of that is committed: it is made before every build and before `next dev`.
import { createHash } from "node:crypto";
import { mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { posix } from "node:path";
import { SOURCE, names, origin } from "../lib/brand.mjs";
import { CATS, DECISIONS, DOCS, GLOSSARY, SHELL_ADRS, TRANSLATED } from "./wiki/docs.mjs";
import { newest, shownDecision, shownDoc, shownPath } from "../lib/shown.mjs";
import { made } from "./wiki/made.mjs";
import { esc, plain, render } from "./wiki/markdown.mjs";

const HERE = "content/wiki", OUT = ".wiki", WEB = "public/wikidata";
/** pages of the wiki that are not articles; no article may take their name */
export const SPECIAL = ["all", "categories", "recent", "random", "statistics", "search"];

/** repositories a visitor cannot open: their name stays, without a link */
const PRIVATE = /^https:\/\/github\.com\/xcycx\/spectra-rs\b/;

export function wiki() {
  const b = JSON.parse(readFileSync(`${HERE}/repo.json`, "utf8")), facts = JSON.parse(readFileSync("lib/data/facts.json", "utf8"));
  const pages = [...readFileSync("lib/pages.ts", "utf8").matchAll(/path: "\/([\w-]+)"/g)].map((m) => m[1]);
  const files = new Set(b.files), folders = new Set(b.files.flatMap((f) => f.split("/").slice(0, -1).map((_, i, a) => a.slice(0, i + 1).join("/"))));
  /** the name of a document that is not shown stands without its link @param {string} md */
  const quiet = (md) => md.replace(/\[\[([^\]|\\]+)(?:\\?\|([^\]]+))?\]\]/g, (all, s, t) => (shownDoc(s) ? all : t ?? DOCS.find(([d]) => d === s)[3].toLowerCase()));
  /** @type {Map<string, any>} */
  const arts = new Map(), pathTo = new Map(), warn = [];
  const add = (a) => {
    if (!/^[a-z0-9][a-z0-9-]*$/.test(a.slug) || arts.has(a.slug) || pages.includes(a.slug) || SPECIAL.includes(a.slug) || /^(index|404|500|wiki$)/.test(a.slug)) throw new Error(`wiki: the name ${a.slug} is taken or not allowed (a page's policy is found by its last path segment, so an article may not be named like a page)`);
    arts.set(a.slug, { log: [], cut: 0, ...a, md: a.kind === "guide" || a.kind === "list" ? quiet(a.md) : a.md });
    if (a.path && a.kind === "document") pathTo.set(a.path, a.slug);
  };

  for (const f of readdirSync(HERE).filter((f) => f.endsWith(".md")).sort()) {
    // <!--open--> … <!--closed--> … <!--end-->: what a guide says while the repository is open, and while it is not
    const either = (t) => t.replace(/<!--open-->\n([\s\S]*?)<!--closed-->\n([\s\S]*?)<!--end-->\n/g, (_, a, b) => (names.open ? a : b));
    const [, head, body] = /^---\n([\s\S]*?)\n---\n([\s\S]*)$/.exec(either(readFileSync(`${HERE}/${f}`, "utf8"))), get = (k) => new RegExp(`^${k}: (.*)$`, "m").exec(head)?.[1];
    const slug = f.slice(0, -3), more = slug === "glossary" ? "\n" + b.docs.glossary.md.replace(/^# .*\n/, "") : "";
    add({ slug, kind: "guide", cat: get("cat"), title: get("title"), say: get("say"), md: body + more, own: `${HERE}/${f}`, box: [...head.matchAll(/^box: (.*?) = (.*)$/gm)].map((m) => [m[1], m[2]]) });
  }
  for (const [slug, cat, path, title, say] of DOCS) if (shownDoc(slug)) add({ slug, kind: "document", cat, title, say, path, ...b.docs[slug], md: b.docs[slug].md.replace(/^\s*# .*\n/, "") });
  for (const [of, lang, name, path, title] of TRANSLATED) if (shownDoc(`${of}-${lang}`)) add({ slug: `${of}-${lang}`, kind: "document", cat: arts.get(of).cat, title, say: `${arts.get(of).title}, ${name}`, path, lang, of, ...b.docs[`${of}-${lang}`], md: b.docs[`${of}-${lang}`].md.replace(/^\s*# .*\n/, "") });
  for (const [slug, cat, title, say, path, md] of made(facts, b)) add({ slug, kind: "list", cat, title, say, path, md: md.trim() + "\n" });
  for (const a of b.adrs.filter((a) => shownDecision(a.id))) {
    const status = /\*\*Status[:.]?\*\*:?\s*([\s\S]*?)(?=\n\n|\n\*\*|\n[-*#]|$)/.exec(a.md)?.[1].replace(/\s+/g, " ").trim() ?? "", f = facts.adrs.find((x) => x.id === a.id), date = f?.d || /\b(20\d\d-\d\d-\d\d)\b/.exec(`${a.title} ${status} ${a.md.slice(0, 400)}`)?.[1] || "";
    const by = /supersed\w+(?: in part)? by \**(ADR-\w+)/i.exec(a.md)?.[1] ?? "";
    add({ slug: a.id.toLowerCase().replace(/ /g, "-"), kind: "decision", cat: "decisions", id: a.id, title: `${a.id}: ${(a.title[0] ?? "").toUpperCase()}${a.title.slice(1).replace(/\s*\(20\d\d-\d\d-\d\d\)\s*$/, "")}`, say: "", path: a.path ?? DECISIONS, line: a.line, md: a.md, cut: a.cut, log: a.log, date, status, by });
  }
  pathTo.set(DECISIONS, "/wiki/categories#decisions"); pathTo.set(`${SHELL_ADRS}README.md`, "/wiki/categories#decisions"); pathTo.set(GLOSSARY, "glossary");
  for (const a of arts.values()) if (a.kind === "decision" && a.path !== DECISIONS) pathTo.set(a.path, a.slug);

  const cats = new Set(CATS.map(([c]) => c)), links = [];                           // [from, to]
  for (const a of arts.values()) if (!cats.has(a.cat)) throw new Error(`wiki: ${a.slug} is in no category`);
  const adrOf = (id) => { const s = id.toLowerCase(); return arts.has(s) ? s : /^adr-0\d{3}$/.test(s) && arts.has(`shell-${s}`) ? `shell-${s}` : null; };
  const commands = new Set(facts.commands.map((c) => c.c)), templates = new Set(facts.templates.map((t) => t.n)), gates = new Set(facts.gates.map((g) => g.id));
  const TERMS = [[/\bboot guard\b/i, "updates-and-rollback", "the-boot-guard"], [/\bthe lab\b/i, "lab"], [/\bwindow rules?\b/i, "window-rules"], [/\bledger\b/i, "releases"], [/\bxcygreet\b/, "xcygreet"], [/\bxcyfiles\b/, "xcyfiles"], [/\bxcyview\b/, "xcyview"], [/\bxcyplay\b/, "xcyplay"], [/\bxcyshot\b/, "xcyshot"], [/\bxcysh\b/, "xcysh"], [/\bxcywm\b/, "xcywm"], [/\bplaybook\b/i, "playbook"]];

  const told = new Set(facts.commits.slice(0, newest(facts.commits.length)).map((c) => c.sha));
  /** what the history of an article shows: the commits a visitor may read */
  const logOf = (a) => a.log.filter(([sha]) => names.open || (told.has(sha) && shownPath(a.path)));
  for (const a of arts.values()) {
    const from = a.path && a.kind !== "list" ? posix.dirname(a.path) : "", out = new Set();
    const go = (slug, hash = "") => { if (slug !== a.slug) { out.add(slug); } return { href: `/wiki/${slug}${hash}` }; };
    const resolve = (href) => {
      const [, target, hash = ""] = /^([^#]*)(#.*)?$/.exec(href);
      if (!target) return { href: hash };
      const repo = /^https:\/\/github\.com\/xcyOS\/xcyOS(?:\/(blob|tree)\/main)?(\/.*)?$/.exec(target);
      if (repo && !repo[1]) return !names.open ? null : { href: `${SOURCE}${repo[2] ? origin(repo[2]) : ""}${hash}` };
      // no mail links: Markdown reads a display mode such as 1920x1080@59.94 as an address
      if (/^[a-z][a-z0-9+.-]*:/i.test(target) && !repo) return /^https?:/.test(target) && !PRIVATE.test(target) ? { href } : null;
      if (/^\/(wiki\/[\w-]+)?$/.test(target)) { const s = target.slice(6); return arts.has(s) ? go(s, hash) : { href }; }
      if (target[0] === "/" && pages.includes(target.slice(1))) return { href };
      const path = decodeURI(repo ? repo[2].slice(1) : target[0] === "/" ? target.slice(1) : posix.normalize(posix.join(from, target))).replace(/\/$/, "");
      const slug = pathTo.get(path) ?? pathTo.get(`${path}/README.md`);
      if (path === DECISIONS && hash) { const id = /^#(adr-\w+)/.exec(hash)?.[1], s = id && adrOf(id); if (s) return go(s); }
      if (slug) return slug[0] === "/" ? { href: slug } : go(slug, hash);
      if (!names.open && (files.has(path) || folders.has(path) || path === ".")) return null;
      if (files.has(path) || path === ".") return { href: `${SOURCE}/${path === "." ? "" : `blob/main/${origin(path)}`}${hash}` };
      if (folders.has(path)) return { href: `${SOURCE}/tree/main/${origin(path)}` };
      if (path.startsWith("..") || !OK_MISSING.test(path)) warn.push(`${a.slug}: ${href}`);
      return null;
    };
    const md = !/guide|list/.test(a.kind) ? a.md : a.md.replace(/\[\[([^\]|\\]+)(?:\\?\|([^\]]+))?\]\]/g, (_, s, t) => { if (!arts.has(s)) throw new Error(`wiki: ${a.slug} links to ${s}, which is no article`); return `[${t ?? arts.get(s).title}](/wiki/${s})`; });
    const r = render(md, resolve);
    let html = r.html.replace(/<p>%%cut%%<\/p>/g, () => (a.path ? `<p class="wk-cut">${names.open ? `<a href="${esc(`${SOURCE}/blob/main/${origin(a.path)}`)}">` : ""}a passage about a part that no longer exists is left out here${names.open ? "</a>" : ""}</p>` : ""));

    // words that have an article become links, the first time each one is used; never inside another
    // link, a heading or code, except code that is itself a command, a package or a gate
    const used = new Set([a.slug]);
    let deep = 0;
    html = html.split(/(<[^>]+>)/).map((part, i, all) => {
      if (i % 2) { if (/^<(a|h\d|pre|summary)\b/.test(part)) deep++; else if (/^<\/(a|h\d|pre|summary)>/.test(part)) deep--; return part; }
      if (deep || !part.trim()) return part;
      if (all[i - 1] === "<code>") {
        const t = part.trim(), c = /^oxcy ([a-z0-9-]+)/.exec(t)?.[1], once = (k, slug, hash) => { if (used.has(k) || slug === a.slug) return part; used.add(k); go(slug); return `<a href="/wiki/${slug}${hash}">${part}</a>`; };
        if (c && commands.has(c)) return once(`c:${c}`, "oxcy-commands", `#oxcy-${c}`);
        if (templates.has(t) && !arts.has(t)) return once(`p:${t}`, "packages", `#${t}`);
        if (gates.has(t) && /-/.test(t)) return once(`g:${t}`, "gates", "");
        if (arts.has(t) && !used.has(t)) { used.add(t); return `<a href="${go(t).href}">${part}</a>`; }
        return part;
      }
      let s = part.replace(/\bADR-(?:X?\d+)\b/g, (id) => { const to = adrOf(id); return to && to !== a.slug ? `<a href="${go(to).href}">${id}</a>` : id; });
      for (const [re, slug, hash] of TERMS) {
        if (used.has(slug) || a.lang || !arts.has(slug)) continue;
        s = s.split(/(<a\b.*?<\/a>)/).map((p, k) => (k % 2 || used.has(slug) ? p : p.replace(re, (w) => { used.add(slug); return `<a href="${go(slug, hash ? `#${hash}` : "").href}">${w}</a>`; }))).join("");
      }
      return s;
    }).join("");
    if (deep) throw new Error(`wiki: ${a.slug} has an unclosed link or heading`);
    for (const to of out) links.push([a.slug, to]);
    const words = r.text.reduce((n, t) => n + t.t.split(/\s+/).filter(Boolean).length, 0), first = plain(/<p>(?!<b>|<strong>Status|<strong>Date)([\s\S]*?)<\/p>/.exec(html)?.[1] ?? "").replace(/^Context\. /, "");
    Object.assign(a, { html, toc: r.toc.filter((t) => t.d < 4), text: r.text.map((t) => ({ ...t, t: t.t.replace(/%%cut%% ?/g, "") })), words, ids: new Set(r.toc.map((t) => t.id)), say: a.say || (first.length > 190 ? `${first.slice(0, 188).replace(/\s+\S*$/, "")}…` : first) || a.title });
    if (a.box) a.box = a.box.map(([k, v]) => [k, v.replace(/\[\[([^\]|]+)(?:\|([^\]]+))?\]\]/g, (_, s, t) => `<a href="/wiki/${s}">${esc(t ?? arts.get(s).title)}</a>`).replace(/`([^`]+)`/g, "<code>$1</code>")]);
  }

  // an anchor that is not there would leave the reader at the top without a word: the link keeps its page
  for (const a of arts.values()) a.html = a.html.replace(/href="(?:\/wiki\/([\w-]+))?#([^"]*)"/g, (m, slug, id) => { const to = slug ? arts.get(slug) : a; if (!to || to.ids.has(decodeURIComponent(id))) return m; warn.push(`${a.slug}: no #${id} in ${slug ?? "itself"}`); return slug ? `href="/wiki/${slug}"` : 'href="#top"'; });

  const order = [...arts.values()].sort((x, y) => { const c = CATS.findIndex(([k]) => k === x.cat) - CATS.findIndex(([k]) => k === y.cat); return c; });
  const FIRST = ["xcyos", "getting-started", "architecture", "installer", "updates-and-rollback", "names", "glossary", "help", "about-this-wiki", "", "xcywm", "keys-and-gestures", "xcywm-config", "window-rules", "", "system-tool", "oxcy-manual", "oxcy-commands", "", "kernels", "kernel-policy", "", "releases", "packages", "", "gates", "known-failures", "playbook"], rank = (a) => (a.kind === "decision" ? 0 : (FIRST.indexOf(a.slug) + 101) % 101);
  order.sort((x, y) => (x.cat === y.cat ? rank(x) - rank(y) : 0));
  const to = Map.groupBy(links, (l) => l[1]), from = Map.groupBy(links, (l) => l[0]), date = (a) => a.log[0]?.[1] ?? "";
  const index = order.map((a) => ({ slug: a.slug, title: a.title, say: a.say, cat: a.cat, kind: a.kind, words: a.words, in: to.get(a.slug)?.length ?? 0, out: from.get(a.slug)?.length ?? 0, date: date(a), changes: logOf(a).length, ...(a.lang && { lang: a.lang, of: a.of }), ...(a.id && { id: a.id, made: a.date, status: a.status.split(/[.;,(]/)[0].trim().toLowerCase().slice(0, 40) }) }));

  rmSync(OUT, { recursive: true, force: true }); rmSync(WEB, { recursive: true, force: true });
  mkdirSync(`${OUT}/pages`, { recursive: true }); mkdirSync(`${WEB}/src`, { recursive: true });
  const hashed = (name, body) => { const f = `${name}.${createHash("sha256").update(body).digest("hex").slice(0, 10)}.json`; writeFileSync(`${WEB}/${f}`, body); return `/wikidata/${f}`; };
  const cards = hashed("cards", JSON.stringify(index.map((a) => [a.slug, a.title, a.cat, a.say, a.words])));
  const search = hashed("text", JSON.stringify(order.map((a) => [a.slug, a.text.map((t) => [t.id, t.h, t.t])])));
  const matrix = CATS.map(([x]) => CATS.map(([y]) => links.filter(([p, q]) => arts.get(p).cat === x && arts.get(q).cat === y).length));
  writeFileSync(`${OUT}/index.json`, JSON.stringify({ cards, search, sha: b.sha, date: b.date, left: b.left.length, links: links.length, matrix, cats: CATS, names: [...SPECIAL, ...index.map((a) => a.slug)], list: index }));
  for (const a of order) {
    const same = order.filter((x) => x.cat === a.cat && !x.lang), i = same.indexOf(a.lang ? arts.get(a.of) : a), brief = (x) => x && [x.slug, x.title];
    const near = [...new Set([...(from.get(a.slug) ?? []).map((l) => l[1]), ...(to.get(a.slug) ?? []).map((l) => l[0])])].map((s) => ({ s, n: links.filter(([p, q]) => (p === a.slug && q === s) || (q === a.slug && p === s)).length * 100 - Math.abs((to.get(s)?.length ?? 0) - 6) })).sort((x, y) => y.n - x.n).slice(0, 6).map((x) => brief(arts.get(x.s)));
    writeFileSync(`${OUT}/pages/${a.slug}.json`, JSON.stringify({
      html: a.html, toc: a.toc, log: logOf(a), first: told.has(a.log.at(-1)?.[0]) || names.open ? a.log.at(-1)?.[0] ?? "" : "", cut: a.cut, path: a.path ?? "", own: a.own ?? "", line: a.line ?? 0, box: a.box ?? [], status: a.status ?? "", by: a.by ? adrOf(a.by) : "",
      langs: [...arts.values()].filter((x) => x.of === (a.of ?? a.slug) || (a.of && x.slug === a.of)).filter((x) => x !== a).map((x) => [x.slug, x.lang ? TRANSLATED.find((t) => t[1] === x.lang)[2] : "English", x.lang ?? "en"]),
      back: (to.get(a.slug) ?? []).map((l) => brief(arts.get(l[0]))), near, prev: brief(same[i - 1]) ?? null, next: brief(same[i + 1]) ?? null,
    }));
    writeFileSync(`${WEB}/src/${a.slug}.md`, a.md.replace(/%%cut%%/g, "<!-- a passage about a part that no longer exists is left out here -->"));
  }
  const lost = index.filter((a) => !a.in && a.kind !== "decision" && !a.lang).map((a) => a.slug);
  console.log(`wiki: ${index.length} articles, ${index.reduce((n, a) => n + a.words, 0).toLocaleString("en")} words, ${links.length} links between them${lost.length ? `; nothing links to ${lost.join(", ")}` : ""}`);
  if (warn.length) console.log(`wiki: ${warn.length} links in the documents lead nowhere and are shown without one\n  ${warn.slice(0, +(process.env.WIKI_WARN ?? 5)).join("\n  ")}`);
  return index;
}
/** paths a document names that were never meant as a file of the tree */
const OK_MISSING = /^(target|work|hostdir)\//;
if (import.meta.filename === process.argv[1]) wiki();
