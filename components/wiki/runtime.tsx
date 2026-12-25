"use client";

// What makes an article more than a document: links that change the page without loading it again, a
// card that says where a link leads, tables that sort and filter, code that can be copied, contents
// that follow the reader, and the memory of what was read. The article itself is server HTML; this
// only adds to it.
import { useRouter } from "next/navigation";
import { useEffect, useRef } from "react";
import { cards, type Card } from "@/lib/wiki-search";

export const SEEN = "xcyos-wiki-seen";
export const seen = (): string[] => { try { const v = JSON.parse(localStorage.getItem(SEEN) ?? "[]"); return Array.isArray(v) ? v.filter((x) => typeof x === "string") : []; } catch { return []; } };
const reduced = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
const make = <K extends keyof HTMLElementTagNameMap>(tag: K, cls: string, text = "") => { const e = document.createElement(tag); e.className = cls; e.textContent = text; return e; };

/** a click on a head sorts by that column: numbers as numbers, a second click the other way round */
function sortable(table: HTMLTableElement, on: AddEventListenerOptions) {
  const body = table.tBodies[0], heads = [...(table.tHead?.rows[0]?.cells ?? [])], order = [...body.rows];
  heads.forEach((th, k) => {
    if (!th.textContent!.trim()) return;
    const b = make("button", "wk-so"); b.type = "button"; b.append(...th.childNodes); th.append(b);
    b.addEventListener("click", () => {
      const was = th.getAttribute("aria-sort"), dir = was === "ascending" ? "descending" : was === "descending" ? "" : "ascending";
      heads.forEach((h) => h.removeAttribute("aria-sort"));
      if (dir) th.setAttribute("aria-sort", dir);
      const val = (r: HTMLTableRowElement) => r.cells[k]?.textContent?.trim() ?? "", nums = order.every((r) => !val(r) || /^[-+]?[\d.,]/.test(val(r))), num = (s: string) => parseFloat(s.replace(/,/g, "")) || 0;
      const rows = dir ? [...order].sort((x, y) => (nums ? num(val(x)) - num(val(y)) : val(x).localeCompare(val(y), "en", { numeric: true })) * (dir === "ascending" ? 1 : -1)) : order;
      body.append(...rows);
    }, on);
  });
}

function filterable(wrap: HTMLElement, table: HTMLTableElement, on: AddEventListenerOptions) {
  const rows = [...table.tBodies[0].rows], text = rows.map((r) => r.textContent!.toLowerCase()), box = make("div", "wk-fi"), input = make("input", ""), n = make("span", "", `${rows.length} rows`);
  input.type = "search"; input.placeholder = "filter this table"; input.setAttribute("aria-label", "filter this table"); input.spellcheck = false; n.setAttribute("aria-live", "polite");
  input.addEventListener("input", () => {
    const words = input.value.toLowerCase().split(/\s+/).filter(Boolean);
    let left = 0;
    rows.forEach((r, i) => { r.hidden = !words.every((w) => text[i].includes(w)); if (!r.hidden) left++; });
    n.textContent = words.length ? `${left} of ${rows.length} rows` : `${rows.length} rows`;
  }, on);
  box.append(input, n); wrap.before(box);
  return box;
}

export function WikiRuntime({ slug, urls }: { slug?: string; urls: { cards: string } }) {
  const at = useRef<HTMLElement>(null), card = useRef<HTMLDivElement>(null), router = useRouter();

  useEffect(() => {
    const main = at.current!.closest("main")!, stop = new AbortController(), on = { signal: stop.signal }, undo: (() => void)[] = [];
    const link = (e: Event) => { const a = (e.target as Element).closest?.("a"); return a && a.origin === location.origin && !a.pathname.startsWith("/wikidata/") ? a : null; };

    // a plain click on a link of the site changes the page in place, as <Link> does
    main.addEventListener("click", (e) => {
      const a = link(e);
      if (!a || e.defaultPrevented || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || a.target || (a.pathname === location.pathname && a.hash)) return;
      e.preventDefault(); router.push(a.pathname + a.search + a.hash);
    }, on);
    const warmed = new Set([location.pathname]);
    const warm = (e: Event) => { const a = link(e); if (a && !warmed.has(a.pathname)) { warmed.add(a.pathname); router.prefetch(a.pathname); } };
    main.addEventListener("pointerover", warm, { ...on, passive: true }); main.addEventListener("focusin", warm, on);

    // the card: after a moment of rest on a link to an article
    const box = card.current!; let timer = 0, over: Element | null = null;
    const hide = () => { clearTimeout(timer); over = null; box.hidden = true; };
    const show = (a: HTMLAnchorElement, [, title, , say, words]: Card) => {
      box.replaceChildren(make("b", "", title), make("span", "", say), make("em", "", `${Math.max(1, Math.round(words / 220))} min read`));
      box.hidden = false;
      const z = box.currentCSSZoom || 1, r = a.getClientRects()[0] ?? a.getBoundingClientRect(), h = box.offsetHeight * z, w = box.offsetWidth * z, below = r.bottom + h + 14 < innerHeight;
      box.style.left = `${Math.max(12, Math.min(r.left, innerWidth - w - 24)) / z}px`; box.style.top = `${(below ? r.bottom + 8 : Math.max(8, r.top - h - 8)) / z}px`;
    };
    if (matchMedia("(hover: hover)").matches) {
      main.addEventListener("pointerover", (e) => {
        const a = link(e), to = a && /^\/wiki\/([\w-]+)$/.exec(a.pathname)?.[1];
        if (a === over) return;
        hide();
        if (!a || !to || to === slug || !a.closest(".wk-b")) return;
        over = a;
        timer = window.setTimeout(() => cards(urls.cards).then((l) => { const c = l.find((x) => x[0] === to); if (c && over === a) show(a, c); }, () => {}), 260);
      }, { ...on, passive: true });
      main.addEventListener("pointerleave", hide, on); addEventListener("scroll", hide, { ...on, passive: true }); document.addEventListener("keydown", (e) => { if (e.key === "Escape") hide(); }, on);
    }

    const body = main.querySelector<HTMLElement>(".wk-b");
    if (body && !body.dataset.on) {
      body.dataset.on = "1";
      for (const c of body.querySelectorAll<HTMLElement>(".wk-c")) { const b = make("button", "cp", "copy"); b.type = "button"; b.setAttribute("aria-label", "copy this code"); c.append(b); }
      for (const w of body.querySelectorAll<HTMLElement>(".wk-t")) {
        const t = w.querySelector("table")!, n = t.tBodies[0]?.rows.length ?? 0;
        if (t.tHead && n > 4) sortable(t, on);
        if (n > 14) { const f = filterable(w, t, on); undo.push(() => f.remove()); }
      }
      undo.push(() => { delete body.dataset.on; body.querySelectorAll(".wk-c>.cp").forEach((b) => b.remove()); body.querySelectorAll<HTMLElement>(".wk-so").forEach((b) => b.replaceWith(...b.childNodes)); body.querySelectorAll("tr[hidden]").forEach((r) => r.removeAttribute("hidden")); });
    }
    main.addEventListener("click", (e) => {
      const b = (e.target as Element).closest<HTMLButtonElement>(".wk-c>.cp"), say = (t: string) => { b!.textContent = t; setTimeout(() => { b!.textContent = "copy"; }, 1400); };
      if (b) navigator.clipboard.writeText(b.parentElement!.querySelector("pre")!.innerText).then(() => say("copied"), () => say("not allowed"));
    }, on);

    // contents: the section at the top of the window is the one being read
    const toc = main.querySelector<HTMLElement>(".wk-toc"), marks = body ? [...body.querySelectorAll<HTMLElement>("h2[id],h3[id]")] : [];
    if (toc && marks.length) {
      const by = new Map([...toc.querySelectorAll("a")].map((a) => [decodeURIComponent(a.hash.slice(1)), a]));
      let now: Element | undefined, due = 0;
      const spy = () => {
        due = 0;
        let lo = 0, hi = marks.length;                           // headings are in order: halve, and few of them are measured
        while (lo < hi) { const m = (lo + hi) >> 1; if (marks[m].getBoundingClientRect().top < 130) lo = m + 1; else hi = m; }
        const a = by.get(marks[lo - 1]?.id ?? "");
        if (a === now) return;
        now?.removeAttribute("aria-current"); a?.setAttribute("aria-current", "true"); now = a;
        if (a && toc.scrollHeight > toc.clientHeight) toc.scrollTo({ top: a.offsetTop - toc.clientHeight / 2, behavior: reduced() ? "auto" : "smooth" });
      };
      addEventListener("scroll", () => { due ||= requestAnimationFrame(spy); }, { ...on, passive: true });
      undo.push(() => cancelAnimationFrame(due));
      spy();
    }
    if (slug) try { localStorage.setItem(SEEN, JSON.stringify([slug, ...seen().filter((s) => s !== slug)].slice(0, 12))); } catch { /* storage is off: nothing is remembered */ }
    return () => { stop.abort(); hide(); undo.forEach((f) => f()); };
  }, [router, slug, urls]);

  return <><i ref={at} hidden /><div className="wk-card" ref={card} hidden aria-hidden="true" /></>;
}
