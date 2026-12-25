"use client";

// The search of the wiki: a button that opens a dialog from every article (/ or Ctrl K), and the same
// list standing on its own page, where the words are part of the address and can be shared.
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, type KeyboardEvent } from "react";
import { byTitle, cards, search, wordsOf, type Hit } from "@/lib/wiki-search";

interface Props { urls: { cards: string; text: string }; cats: Record<string, string> }

function useHits(q: string, urls: Props["urls"]) {
  const [got, setGot] = useState<{ q: string; hits: Hit[]; whole: boolean; failed?: boolean }>({ q: "", hits: [], whole: true });
  useEffect(() => {
    const words = wordsOf(q);
    if (!words.length) return;
    let on = true, done = false;
    cards(urls.cards).then((c) => { if (on && !done) setGot({ q, hits: byTitle(c, words), whole: false }); }, () => {});
    const t = setTimeout(() => search(q, urls).then((hits) => { done = true; if (on) setGot({ q, hits, whole: true }); }, () => { if (on) setGot((g) => ({ ...g, q, whole: true, failed: true })); }), 90);
    return () => { on = false; clearTimeout(t); };
  }, [q, urls]);
  return wordsOf(q).length ? got : { q: "", hits: [], whole: true };
}

const at = (h: Hit, id = "") => `/wiki/${h.slug}${id ? `#${id}` : ""}`;
/** where Enter leads: an article that was named opens at its top, any other at the words */
const place = (h: Hit) => at(h, h.named ? "" : h.parts[0]?.id);
const Bits = ({ bits }: { bits: string[] }) => <>{bits.map((b, i) => (i % 2 ? <mark key={i}>{b}</mark> : b))}</>;
const status = (g: ReturnType<typeof useHits>) => (!g.q ? "" : g.failed ? "the full text did not load; these are the titles" : `${g.hits.length} ${g.hits.length === 1 ? "article" : "articles"}${g.whole ? "" : ", reading the text…"}`);

export function WikiSearch({ urls, cats, big }: Props & { big?: boolean }) {
  const router = useRouter(), box = useRef<HTMLDialogElement>(null), input = useRef<HTMLInputElement>(null), [q, setQ] = useState(""), [act, setAct] = useState(0);
  const got = useHits(q, urls), rows = got.hits.slice(0, 12), on = Math.min(act, rows.length - 1);
  const open = () => { if (!box.current!.open) { box.current!.showModal(); input.current!.select(); } cards(urls.cards).catch(() => {}); };
  const go = (href: string) => { box.current!.close(); router.push(href); };
  useEffect(() => {
    const key = (e: globalThis.KeyboardEvent) => {
      const el = e.target as HTMLElement, typing = /^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName) || el.isContentEditable;
      if ((e.key === "/" && !typing && !e.ctrlKey && !e.metaKey && !e.altKey) || (e.key.toLowerCase() === "k" && (e.ctrlKey || e.metaKey) && !e.altKey)) { e.preventDefault(); open(); }
    };
    document.addEventListener("keydown", key);
    return () => document.removeEventListener("keydown", key);
  });
  const onKey = (e: KeyboardEvent) => {
    const step = e.key === "ArrowDown" ? 1 : e.key === "ArrowUp" ? -1 : 0;
    if (step && rows.length) { e.preventDefault(); const n = (on + step + rows.length) % rows.length; setAct(n); document.getElementById(`wks-${n}`)?.scrollIntoView({ block: "nearest" }); }
    else if (e.key === "Escape") { e.preventDefault(); box.current?.close(); }       // a search field would only empty itself
    else if (e.key === "Enter" && q.trim()) { e.preventDefault(); go(rows[on] ? place(rows[on]) : `/wiki/search?q=${encodeURIComponent(q.trim())}`); }
  };
  return (
    <>
      <button type="button" className={big ? "wk-sb big" : "wk-sb"} onClick={open} onPointerEnter={() => cards(urls.cards).catch(() => {})} aria-keyshortcuts="/ Control+K" aria-haspopup="dialog"><span>search the wiki</span><kbd>/</kbd></button>
      <dialog ref={box} className="wk-sd" aria-label="search the wiki" onClick={(e) => { if (e.target === box.current) box.current!.close(); }}>
        <div>
          <input ref={input} type="search" role="combobox" aria-expanded={rows.length > 0} aria-controls="wks" aria-autocomplete="list" aria-activedescendant={rows.length ? `wks-${on}` : undefined} aria-label="words to look for" placeholder="a command, an option, an error message…" autoComplete="off" spellCheck={false} value={q} onChange={(e) => { setQ(e.target.value); setAct(0); }} onKeyDown={onKey} />
          <ul id="wks" role="listbox" aria-label="articles" hidden={!rows.length}>
            {rows.map((h, i) => (
              <li key={h.slug} id={`wks-${i}`} role="option" aria-selected={i === on} onPointerMove={() => setAct(i)} onClick={() => go(place(h))}>
                <b>{h.title}</b><em>{cats[h.cat]}</em>
                <span>{h.parts[0] ? <>{h.parts[0].heading ? <i>{h.parts[0].heading}{h.parts[0].bits.join("") ? ": " : ""}</i> : null}<Bits bits={h.parts[0].bits} /></> : h.say}</span>
              </li>
            ))}
          </ul>
          {got.q && got.whole && !rows.length ? <p className="wk-sn">Nothing has all of these words. Try fewer, or a part of one.</p> : null}
          <p className="wk-sf"><span aria-live="polite">{status(got) || "titles first, then every sentence"}</span>{got.hits.length > rows.length ? <button type="button" onClick={() => go(`/wiki/search?q=${encodeURIComponent(q.trim())}`)}>show all</button> : null}<span className="wk-k"><kbd>↑</kbd><kbd>↓</kbd> choose <kbd>↵</kbd> open <kbd>esc</kbd> close</span></p>
        </div>
      </dialog>
    </>
  );
}

/** the search as a page: the address holds the words */
export function WikiSearchPage({ urls, cats }: Props) {
  const [q, setQ] = useState(""), [cat, setCat] = useState(""), input = useRef<HTMLInputElement>(null);
  useEffect(() => {
    const read = () => setQ(new URLSearchParams(location.search).get("q") ?? "");
    read(); input.current!.focus({ preventScroll: true });
    addEventListener("popstate", read);
    return () => removeEventListener("popstate", read);
  }, []);
  const got = useHits(q, urls), groups = Object.entries(Object.groupBy(got.hits, (h) => h.cat)), rows = got.hits.filter((h) => !cat || h.cat === cat).slice(0, 60);
  const type = (v: string) => { setQ(v); setCat(""); history.replaceState(null, "", v.trim() ? `?q=${encodeURIComponent(v.trim())}` : location.pathname); };
  return (
    <div className="wk-sp">
      <div className="fnd" role="search" aria-label="the wiki"><input ref={input} type="search" aria-label="words to look for" placeholder="a command, an option, an error message…" autoComplete="off" spellCheck={false} value={q} onChange={(e) => type(e.target.value)} />
        {groups.length > 1 ? groups.map(([k, l]) => <button key={k} type="button" className="chip" aria-pressed={cat === k} onClick={() => setCat(cat === k ? "" : k)}>{cats[k]}<b>{l!.length}</b></button>) : null}<span className="fnd-n" aria-live="polite">{status(got)}</span></div>
      {got.q && got.whole && !rows.length ? <p className="desc">Nothing has all of these words. Try fewer, or a part of one.</p> : null}
      <ol className="wk-sr">{rows.map((h) => <li key={h.slug}><a href={at(h)}>{h.title}</a> <em>{cats[h.cat]}</em>{h.parts.length ? <ul>{h.parts.map((p) => <li key={p.id}><a href={at(h, p.id)}>{p.heading || "at the top"}</a><span><Bits bits={p.bits} /></span></li>)}</ul> : <p>{h.say}</p>}</li>)}</ol>
    </div>
  );
}
