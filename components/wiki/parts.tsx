"use client";

// The small moving parts of the wiki: the views of an article, the reader's settings, what was read
// lately, and the way to a random article.
import { useRouter } from "next/navigation";
import { useEffect, useId, useRef, useState, useSyncExternalStore, type KeyboardEvent, type ReactNode } from "react";
import { Diff } from "@/components/commits";
import type { Change } from "@/lib/wiki";
import { cards, type Card } from "@/lib/wiki-search";
import { SEEN, seen } from "./runtime";

function Source({ url }: { url: string }) {
  const [text, setText] = useState<string | null>(null), [bad, setBad] = useState(false);
  useEffect(() => { let on = true; fetch(url).then((r) => { if (!r.ok) throw new Error(); return r.text(); }).then((t) => { if (on) setText(t); }, () => { if (on) setBad(true); }); return () => { on = false; }; }, [url]);
  if (bad) return <p className="desc">The source did not load. Try again in a moment.</p>;
  return text === null ? <p className="desc">reading…</p> : <><p className="wk-m">{text.split("\n").length.toLocaleString("en")} lines of Markdown · <a href={url} download>download</a></p><pre className="pre wk-src" tabIndex={0} aria-label="source of this article">{text}</pre></>;
}

/** `file` is the document on GitHub, empty while nobody can open it there. `first` is the commit that wrote it, which
    may be older than any that is shown: it has nothing before it, so there is nothing to compare it with */
function History({ log, first, path, file }: { log: Change[]; first: string; path: string; file: string }) {
  const [open, setOpen] = useState<string | null>(null), day = (d: string) => new Date(d).toLocaleDateString("en", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });
  return (
    <ol className="wk-hi">
      {log.map(([sha, date, subject, add, del], i) => (
        <li key={sha}>
          <button type="button" aria-expanded={open === sha} onClick={() => setOpen(open === sha ? null : sha)}><code>{sha.slice(0, 7)}</code><b>{subject}</b><span><time dateTime={date}>{day(date)}</time><i className="p">+{add.toLocaleString("en")}</i><i className="m">−{del.toLocaleString("en")}</i>{i === 0 ? <em>shown now</em> : null}</span></button>
          {open !== sha ? null : sha !== first ? <Diff sha={sha} only={path} auto /> : <><p className="wk-m">The first version, {add.toLocaleString("en")} lines: there is nothing before it to compare with.</p><div className="eco-links"><a className="btn" href={file ? file.replace("/blob/main/", `/blob/${sha}/`) : undefined}>the text as it was then</a></div></>}
        </li>
      ))}
    </ol>
  );
}

/** the views of one article. The article is always in the page, so it can be found and printed */
export function WikiViews({ source, log, first, path, file, back, children }: { source: string; log: Change[]; first: string; path: string; file: string; back: ReactNode; children: ReactNode }) {
  const id = useId(), [on, setOn] = useState(0), tabs = useRef<HTMLDivElement>(null);
  const views: [string, ReactNode][] = [["article", null], ["source", <Source key="s" url={source} />], ...(log.length ? [[`history`, <History key="h" log={log} first={first} path={path} file={file} />] as [string, ReactNode]] : []), ["what links here", back]];
  const key = (e: KeyboardEvent) => {
    const n = e.key === "ArrowRight" ? on + 1 : e.key === "ArrowLeft" ? on - 1 : e.key === "Home" ? 0 : e.key === "End" ? views.length - 1 : null;
    if (n === null) return;
    e.preventDefault(); const k = (n + views.length) % views.length; setOn(k); (tabs.current!.children[k] as HTMLElement).focus();
  };
  return (
    <>
      <div className="wk-tabs" role="tablist" aria-label="views of this article" ref={tabs} onKeyDown={key}>{views.map(([name], i) => <button key={name} type="button" role="tab" id={`${id}t${i}`} aria-controls={`${id}p`} aria-selected={i === on} tabIndex={i === on ? 0 : -1} onClick={() => setOn(i)}>{name}{name === "history" ? <b>{log.length}</b> : null}</button>)}</div>
      <div role="tabpanel" id={`${id}p`} aria-labelledby={`${id}t${on}`}><div hidden={on > 0}>{children}</div>{views[on][1]}</div>
    </>
  );
}

const LOOK = "xcyos-wiki-look", heard = new Set<() => void>();
let look: string | null = null;
const readLook = () => { if (look === null) { try { look = localStorage.getItem(LOOK) ?? ""; } catch { look = ""; } } return look; };
const setLook = (word: string, group: string) => {
  look = [...readLook().split(" ").filter((w) => w && !w.startsWith(group)), word].filter(Boolean).join(" ");
  try { localStorage.setItem(LOOK, look); } catch { /* kept until the tab closes */ }
  heard.forEach((f) => f());
};
const hearLook = (f: () => void) => { heard.add(f); return () => { heard.delete(f); }; };
/** width and size of the text, for every article from now on */
export function WikiLook() {
  const v = useSyncExternalStore(hearLook, readLook, () => ""), box = useRef<HTMLDivElement>(null);
  useEffect(() => { box.current!.closest("main")!.dataset.look = v; }, [v]);
  const row = (label: string, group: string, opts: [string, string][]) => <div role="group" aria-label={label}><span>{label}</span>{opts.map(([w, t]) => <button key={t} type="button" aria-pressed={(v.split(" ").find((x) => x.startsWith(group)) ?? "") === w} onClick={() => setLook(w, group)}>{t}</button>)}</div>;
  return <div className="wk-look" ref={box}>{row("text", "s-", [["s-small", "small"], ["", "normal"], ["s-large", "large"]])}{row("width", "w-", [["", "normal"], ["w-wide", "wide"]])}</div>;
}

const none: string[] = [];
let last = "", lastList = none;
const seenNow = () => { let s = ""; try { s = localStorage.getItem(SEEN) ?? ""; } catch { /* storage is off */ } if (s !== last) { last = s; lastList = seen(); } return lastList; };
/** the articles this browser opened last; nothing is there before the first one */
export function WikiSeen({ urls, skip }: { urls: { cards: string }; skip?: string }) {
  const slugs = useSyncExternalStore((f) => { addEventListener("storage", f); return () => removeEventListener("storage", f); }, seenNow, () => none), [list, setList] = useState<Card[]>([]), any = slugs.some((s) => s !== skip);
  useEffect(() => { if (any) cards(urls.cards).then(setList, () => {}); }, [any, urls]);
  const rows = slugs.filter((s) => s !== skip).flatMap((s) => list.filter((c) => c[0] === s)).slice(0, 6);
  return rows.length ? <section className="wk-seen"><h2>read lately</h2><ul>{rows.map(([s, t]) => <li key={s}><a href={`/wiki/${s}`}>{t}</a></li>)}</ul></section> : null;
}

/** picks an article and goes there; the address of this page stays out of the history */
export function WikiRandom({ urls }: { urls: { cards: string } }) {
  const router = useRouter(), [bad, setBad] = useState(false);
  useEffect(() => { let on = true; cards(urls.cards).then((l) => { if (on) router.replace(`/wiki/${l[Math.floor(Math.random() * l.length)][0]}`); }, () => { if (on) setBad(true); }); return () => { on = false; }; }, [router, urls]);
  return <p className="desc" aria-live="polite">{bad ? "The list of articles did not load. Try again in a moment." : "Picking one…"}</p>;
}
