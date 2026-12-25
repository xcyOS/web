// The page around every article and every list of the wiki: where you are, the articles beside it, and
// the search. Server side.
import Link from "next/link";
import type { ReactNode } from "react";
import { SPECIAL, catName, inCat, wiki, type Brief, type Entry } from "@/lib/wiki";
import { WikiSeen } from "./parts";
import { WikiRuntime } from "./runtime";
import { WikiSearch } from "./search";

export const URLS = { cards: wiki.cards, text: wiki.search };
export const CATNAMES = Object.fromEntries(wiki.cats.map(([id, name]) => [id, name]));
export const to = (slug: string) => `/wiki/${slug}`;
export const List = ({ of, cls }: { of: Brief[]; cls?: string }) => <ul className={cls}>{of.map(([s, t]) => <li key={s}><a href={to(s)}>{t}</a></li>)}</ul>;

/** what stands beside an article: its category opened, the others closed. Of the decisions, which are
    many, only the neighbours */
function Side({ entry, here }: { entry?: Entry; here: string }) {
  const list = entry ? inCat(entry.cat) : [], at = list.findIndex((a) => a.slug === (entry?.of ?? here)), near = list.length > 40 ? list.slice(Math.max(0, at - 7), at + 8) : list;
  return (
    <>
      <p className="wk-h">contents</p>
      <ul className="wk-cats">
        {wiki.cats.map(([id, name]) => (
          <li key={id} className={entry?.cat === id ? "on" : undefined}><a href={`/wiki/categories#${id}`}>{name}<b>{inCat(id).length}</b></a>
            {entry?.cat === id ? <ul>{near.map((a) => <li key={a.slug}><a href={to(a.slug)} aria-current={a.slug === (entry.of ?? here) ? "page" : undefined}>{a.id ? <><code>{a.id.replace("ADR-", "")}</code> {a.title.slice(a.id.length + 2)}</> : a.title}</a></li>)}</ul> : null}</li>
        ))}
      </ul>
      <p className="wk-h">the wiki</p>
      <ul className="wk-cats"><li><Link href="/wiki">Main page</Link></li>{SPECIAL.map(([id, name]) => <li key={id}><a href={to(id)} aria-current={id === here ? "page" : undefined}>{name}</a></li>)}<li><a href={to("about-this-wiki")}>About this wiki</a></li></ul>
      <WikiSeen urls={URLS} skip={here} />
    </>
  );
}

export function WikiFrame({ here, entry, title, aside, children, lang }: { here: string; entry?: Entry; title: string; aside?: ReactNode; children: ReactNode; lang?: string }) {
  return (
    <main className={`wrap page wk${aside ? "" : " two"}`}>
      <header className="wk-top">
        <nav className="crumb" aria-label="breadcrumb"><Link href="/">xcyOS</Link><i>/</i><Link href="/wiki">wiki</Link>{entry ? <><i>/</i><a href={`/wiki/categories#${entry.cat}`}>{catName(entry.cat).toLowerCase()}</a></> : null}<i>/</i><b aria-current="page">{(entry?.id ?? title).toLowerCase()}</b></nav>
        <WikiSearch urls={URLS} cats={CATNAMES} />
      </header>
      <nav className="wk-side" aria-label="articles">
        <details className="wk-fold"><summary>all contents</summary><Side entry={entry} here={here} /></details>
        <div className="wk-open"><Side entry={entry} here={here} /></div>
      </nav>
      <article className="wk-main" lang={lang}>
        <h1 className="wk-title">{title}</h1>
        {children}
      </article>
      {aside ? <aside className="wk-aside">{aside}</aside> : null}
      <WikiRuntime slug={entry?.slug} urls={URLS} />
    </main>
  );
}
