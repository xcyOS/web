// The pages of the wiki that are made from its articles.
import type { ComponentType } from "react";
import { Finder } from "@/components/finder";
import { Html, esc } from "@/components/kit";
import { article, articles, catName, inCat, minutes, wiki, type Entry } from "@/lib/wiki";
import { CATNAMES, URLS, to } from "./frame";
import { WikiRandom } from "./parts";
import { WikiSearchPage } from "./search";

const a = (e: Entry) => `<a href="${to(e.slug)}">${esc(e.title)}</a>`;
const day = (d: string) => new Date(d).toLocaleDateString("en", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });
const n = (v: number) => v.toLocaleString("en");

function All() {
  const letter = (e: Entry) => (e.id ? (e.id.startsWith("Shell") ? "Shell decisions" : "Decisions") : e.title[0].toUpperCase());
  const groups = Object.entries(Object.groupBy([...articles].sort((x, y) => (letter(x).length > 1 ? 1 : 0) - (letter(y).length > 1 ? 1 : 0) || (x.id && y.id ? 0 : x.title.localeCompare(y.title, "en"))), letter));
  return (
    <div>
      <Finder label="filter articles" unit="articles" count={articles.length} chips={wiki.cats.map(([id, name]) => [id, name.toLowerCase(), inCat(id).length] as const)} />
      <Html className="wk-az" html={groups.map(([l, list]) => `<section data-g><h2 id="l-${esc(l.toLowerCase().replace(/ /g, "-"))}">${esc(l)}</h2><ul>${list!.map((e) => `<li data-q data-k="${e.cat}">${a(e)}<span>${esc(e.say)}</span></li>`).join("")}</ul></section>`).join("")} />
    </div>
  );
}

function Categories() {
  return (
    <div className="wk-b">
      {wiki.cats.map(([id, name, say]) => (
        <section key={id}><h2 id={id}>{name}</h2><p>{say} {inCat(id).length} articles, {n(inCat(id).reduce((s, e) => s + e.words, 0))} words.{id === "decisions" ? ` ${wiki.left} more are about parts that no longer exist; they are not shown.` : ""}</p>
          <Html html={id === "decisions" ? `<div class="wk-t" tabindex="0" role="group" aria-label="decisions"><table><thead><tr><th scope="col">Decision</th><th scope="col">Status</th><th scope="col">Date</th><th scope="col">Linked from</th></tr></thead><tbody>${inCat(id).map((e) => `<tr><th scope="row">${a(e)}</th><td>${esc(e.status || "accepted")}</td><td>${e.made ?? ""}</td><td class="r">${e.in}</td></tr>`).join("")}</tbody></table></div>` : `<ul class="wk-say2">${inCat(id).map((e) => `<li>${a(e)}<span>${esc(e.say)}</span></li>`).join("")}</ul>`} /></section>
      ))}
    </div>
  );
}

function Recent() {
  const by = new Map<string, { date: string; subject: string; list: { e: Entry; add: number; del: number }[] }>();
  for (const e of articles) for (const [sha, date, subject, add, del] of article(e.slug).log) { const c = by.get(sha) ?? { date, subject, list: [] }; c.list.push({ e, add, del }); by.set(sha, c); }
  const all = [...by].sort((x, y) => y[1].date.localeCompare(x[1].date));
  return <Html className="wk-b" html={`<p>Lists are made from the source code at every build and have no history of their own; their numbers change with it.</p>${all.map(([sha, c]) => `<section class="wk-rc"><h2 id="c-${sha.slice(0, 7)}">${esc(c.subject)}</h2><p><time datetime="${c.date}">${day(c.date)}</time> · <code>${sha.slice(0, 7)}</code> · ${c.list.length} ${c.list.length === 1 ? "article" : "articles"}</p><ul>${c.list.slice(0, 12).map(({ e, add, del }) => `<li>${a(e)} <i class="p">+${n(add)}</i> <i class="m">−${n(del)}</i></li>`).join("")}${c.list.length > 12 ? `<li>and ${c.list.length - 12} more</li>` : ""}</ul></section>`).join("")}`} />;
}

function Statistics() {
  const words = articles.reduce((s, e) => s + e.words, 0), top = (key: "in" | "words", k = 12) => [...articles].sort((x, y) => y[key] - x[key]).slice(0, k), peak = Math.max(...wiki.matrix.flat());
  const bars = (list: Entry[], key: "in" | "words", unit: string) => `<ol class="wk-bar">${list.map((e) => `<li style="--p:${(e[key] / list[0][key]).toFixed(3)}">${a(e)}<b>${n(e[key])}${unit}</b></li>`).join("")}</ol>`;
  const alone = articles.filter((e) => !e.in);
  return (
    <div className="wk-b">
      <dl className="strip">{([["articles", n(articles.length)], ["words", n(words)], ["links between them", n(wiki.links)], ["hours to read it all", String(Math.round(words / 220 / 60))], ["decisions", n(inCat("decisions").length)], ["built from commit", wiki.sha.slice(0, 7)]] as const).map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}</dl>
      <h2 id="linked">Most linked</h2><Html html={bars(top("in"), "in", "")} />
      <h2 id="longest">Longest</h2><Html html={bars(top("words"), "words", "")} />
      <h2 id="between">Who refers to whom</h2>
      <p>Links from the category on the left to the one above. A brighter field has more of them.</p>
      <Html html={`<div class="wk-t" tabindex="0" role="group" aria-label="links between categories"><table class="wk-mx"><thead><tr><td></td>${wiki.cats.map(([, name]) => `<th scope="col">${esc(name)}</th>`).join("")}</tr></thead><tbody>${wiki.matrix.map((row, i) => `<tr><th scope="row">${esc(wiki.cats[i][1])}</th>${row.map((v) => `<td style="--v:${(v / peak).toFixed(3)}">${v || "·"}</td>`).join("")}</tr>`).join("")}</tbody></table></div>`} />
      <h2 id="size">Size of the categories</h2>
      <Html html={`<ol class="wk-bar">${wiki.cats.map(([id]) => ({ id, w: inCat(id).reduce((s, e) => s + e.words, 0) })).sort((x, y) => y.w - x.w).map((c, _, l) => `<li style="--p:${(c.w / l[0].w).toFixed(3)}"><a href="/wiki/categories#${c.id}">${esc(catName(c.id))}</a><b>${n(c.w)} words, ${minutes(c.w)} min</b></li>`).join("")}</ol>`} />
      <h2 id="alone">Nothing links here</h2><p>{alone.length} articles can only be found by search or in the lists. Most are decisions that no other text mentions.</p>
      <Html html={`<ul class="wk-in">${alone.map((e) => `<li><a href="${to(e.slug)}">${esc(e.id ?? e.title)}</a></li>`).join("")}</ul>`} />
    </div>
  );
}

const Random = () => <WikiRandom urls={URLS} />, Search = () => <WikiSearchPage urls={URLS} cats={CATNAMES} />;
export const SPECIALS: Record<string, ComponentType> = { all: All, categories: Categories, recent: Recent, statistics: Statistics, random: Random, search: Search };
