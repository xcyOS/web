import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Html, rich } from "@/components/kit";
import { FromTheTree } from "@/components/licences";
import { List, URLS, WikiFrame, to } from "@/components/wiki/frame";
import { WikiLook, WikiViews } from "@/components/wiki/parts";
import { SPECIALS } from "@/components/wiki/special";
import { OPEN, SITE_REPO } from "@/lib/links";
import { blob } from "@/lib/tree";
import { KINDS, SPECIAL, article, catName, entry, minutes, wiki } from "@/lib/wiki";

export const generateStaticParams = () => [...wiki.list.map((a) => a.slug), ...SPECIAL.map(([s]) => s)].map((slug) => ({ slug }));

export async function generateMetadata({ params }: PageProps<"/wiki/[slug]">): Promise<Metadata> {
  const { slug } = await params, a = entry(slug), s = SPECIAL.find(([id]) => id === slug);
  if (!a && !s) return {};
  const title = `${a?.title ?? s![1]} · xcyOS wiki`, description = a?.say ?? s![2];
  return { title, description, alternates: { canonical: to(slug) }, openGraph: { title, description, url: to(slug), siteName: "xcyOS", type: "article", images: [{ url: "/og.jpg", width: 1200, height: 630 }] } };
}

const day = (d: string) => new Date(d).toLocaleDateString("en", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });

export default async function Wiki({ params }: PageProps<"/wiki/[slug]">) {
  const { slug } = await params, Special = SPECIALS[slug];
  if (Special) { const [, title, say] = SPECIAL.find(([id]) => id === slug)!; return <WikiFrame here={slug} title={title}><p className="wk-say">{say}</p><Special /></WikiFrame>; }
  const e = entry(slug);
  if (!e) notFound();
  const a = article(slug), src = a.own ? SITE_REPO && `${SITE_REPO}/edit/main/${a.own}` : OPEN ? blob(a.path, a.line || undefined) : undefined, edit = a.own ? src : e.kind === "list" ? "" : src?.replace("/blob/", "/edit/"), toc = a.toc.length > 2;
  const contents = <ol>{a.toc.map((t) => <li key={t.id} className={t.d > 2 ? "in" : undefined}><a href={`#${t.id}`}>{t.t}</a></li>)}</ol>;
  return (
    <WikiFrame here={slug} entry={e} title={e.title} lang={e.lang} aside={<>
      <dl className="wk-box">
        {a.box.map(([k, v]) => <div key={k}><dt>{k}</dt><dd dangerouslySetInnerHTML={{ __html: v }} /></div>)}
        {e.id ? <><div><dt>Status</dt><dd className={`st-${(e.status || "accepted").split(" ")[0]}`}>{e.status || "accepted"}</dd></div>{e.made ? <div><dt>Decided</dt><dd>{day(e.made)}</dd></div> : null}{a.by ? <div><dt>Replaced by</dt><dd><a href={to(a.by)}>{entry(a.by)!.id}</a></dd></div> : null}</> : null}
        <div><dt>Kind</dt><dd>{KINDS[e.kind]}</dd></div>
        <div><dt>Category</dt><dd><a href={`/wiki/categories#${e.cat}`}>{catName(e.cat)}</a></dd></div>
        <div><dt>Length</dt><dd>{e.words.toLocaleString("en")} words, {minutes(e.words)} min</dd></div>
        {e.date ? <div><dt>Last change</dt><dd><time dateTime={e.date}>{day(e.date)}</time></dd></div> : null}
        {a.langs.length ? <div><dt>Languages</dt><dd>{a.langs.map(([s, name, l]) => <a key={s} href={to(s)} hrefLang={l} lang={l}>{name}</a>)}</dd></div> : null}
        <div><dt>Source</dt><dd><a className={src && "ext"} href={src}>{(a.own || a.path).split("/").at(-1)}</a>{edit ? <> · <a className="ext" href={edit}>edit</a></> : null}</dd></div>
      </dl>
      {toc ? <nav className="wk-toc" aria-label="on this page"><p className="wk-h">on this page</p>{contents}</nav> : null}
      <WikiLook />
    </>}>
      {e.id ? null : <Html className="wk-say" html={rich(e.say)} />}
      <WikiViews source={`${URLS.cards.replace(/[^/]*$/, "")}src/${slug}.md`} log={a.log} first={a.first} path={a.path} file={(OPEN && a.path && blob(a.path)) || ""} back={a.back.length ? <><p className="wk-m">{a.back.length} {a.back.length === 1 ? "article links" : "articles link"} here</p><List of={a.back} cls="wk-l" /></> : <p className="desc">No article links here yet.</p>}>
        {toc ? <details className="wk-fold wk-toc2"><summary>on this page</summary>{contents}</details> : null}
        {a.cut ? <p className="wk-m">{a.cut === 1 ? "One passage" : `${a.cut} passages`} about parts that no longer exist {a.cut === 1 ? "is" : "are"} left out.{src ? <> <a href={src}>The whole text</a> is in the repository.</> : null}</p> : null}
        <Html className="wk-b" html={a.html} />
        {a.near.length ? <section className="wk-see"><h2 id="see-also">See also</h2><List of={a.near} cls="wk-l" /></section> : null}
      </WikiViews>
      {a.path ? <FromTheTree /> : null}
      <nav className="pn" aria-label="other articles">
        {a.prev ? <a className="pn-a" href={to(a.prev[0])}><span className="k">← before</span><b>{a.prev[1]}</b></a> : <Link className="pn-a" href="/wiki"><span className="k">← back</span><b>the wiki</b></Link>}
        {a.next ? <a className="pn-a pn-n" href={to(a.next[0])}><span className="k">next →</span><b>{a.next[1]}</b></a> : <a className="pn-a pn-n" href={to("all")}><span className="k">next →</span><b>all articles</b></a>}
      </nav>
    </WikiFrame>
  );
}
