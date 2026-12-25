"use client";

// The wiki's search, in the browser. Titles and their first sentence (12 KB on the wire) come when a
// reader reaches for the search; the full text (about 380 KB) only once there is something to look for.
export type Card = [slug: string, title: string, cat: string, say: string, words: number];
type Text = [slug: string, parts: [id: string, heading: string, text: string][]];
export interface Hit { slug: string; title: string; cat: string; say: string; score: number; named: boolean; parts: { id: string; heading: string; bits: string[] }[] }

const once = <T,>(load: (url: string) => Promise<T>) => { let p: Promise<T> | null = null; return (url: string) => (p ??= load(url).catch((e) => { p = null; throw e; })); };
/** one spelling for night_light, night-light and night light; a character for a character, so places stay places */
const fold = (s: string) => s.toLowerCase().replace(/[_-]/g, " ");
const json = async (url: string) => { const r = await fetch(url); if (!r.ok) throw new Error(String(r.status)); return r.json(); };
export const cards = once<Card[]>(json);
/** each part with its text in small letters beside it: folding a megabyte on every key would be felt */
const texts = once(async (url) => ((await json(url)) as Text[]).map(([slug, parts]) => ({ slug, parts: parts.map(([id, heading, text]) => ({ id, heading, text, low: fold(text), head: fold(heading) })) })));

export const wordsOf = (q: string) => [...new Set(fold(q).split(/\s+/).filter((w) => w.length > 1 || /\d/.test(w)))].slice(0, 8);

/** the text around the first hit, cut at words: [before, hit, between, hit, …], every odd one is a hit */
function snippet(text: string, low: string, words: string[]): string[] {
  const at = Math.min(...words.map((w) => low.indexOf(w)).filter((i) => i >= 0));
  if (!Number.isFinite(at)) return [text.slice(0, 150) + (text.length > 150 ? "…" : "")];
  let from = Math.max(0, at - 50), to = Math.min(text.length, at + 130);
  if (from) from = text.indexOf(" ", from) + 1 || from;
  if (to < text.length) to = text.lastIndexOf(" ", to);
  const out = [from ? "…" : ""], cut = low.slice(from, to);
  for (let i = 0; i < cut.length;) {
    const next = words.map((w) => [cut.indexOf(w, i), w.length] as const).filter(([k]) => k >= 0).sort((a, b) => a[0] - b[0] || b[1] - a[1])[0];
    if (!next) { out[out.length - 1] += text.slice(from + i, to); break; }
    out[out.length - 1] += text.slice(from + i, from + next[0]);
    out.push(text.slice(from + next[0], from + next[0] + next[1]), "");
    i = next[0] + next[1];
  }
  if (to < text.length) out[out.length - 1] += "…";
  return out;
}

const count = (low: string, w: string) => { let n = 0; for (let i = low.indexOf(w); i >= 0 && n < 9; i = low.indexOf(w, i + w.length)) n++; return n; };

/** by title only: what can be said before the full text is here */
export function byTitle(list: Card[], words: string[]): Hit[] {
  return list.flatMap(([slug, title, cat, say]) => {
    const t = fold(title), s = fold(say), k = fold(slug);
    if (!words.every((w) => t.includes(w) || k.includes(w) || s.includes(w))) return [];
    const score = words.reduce((n, w) => n + (t === w || k === w ? 90 : t.startsWith(w) ? 50 : new RegExp(`(^|\\W)${w.replace(/[^\p{L}\p{N}]/gu, "\\$&")}`, "u").test(t) ? 34 : t.includes(w) ? 16 : 4), 0);
    return [{ slug, title, cat, say, score, named: score >= 16 * words.length, parts: [] }];
  }).sort((a, b) => b.score - a.score);
}

/** every article that has all the words, best first, with its best places */
export async function search(q: string, urls: { cards: string; text: string }): Promise<Hit[]> {
  const words = wordsOf(q), whole = fold(q).trim().replace(/\s+/g, " ");
  if (!words.length) return [];
  const [list, all] = await Promise.all([cards(urls.cards), texts(urls.text)]), title = new Map(byTitle(list, words).map((h) => [h.slug, h])), card = new Map(list.map((c) => [c[0], c]));
  const hits: Hit[] = [];
  for (const { slug, parts } of all) {
    const c = card.get(slug), named = title.get(slug);
    if (!c) continue;
    const name = fold(c[1]);
    if (!named && !words.every((w) => name.includes(w) || parts.some((p) => p.low.includes(w) || p.head.includes(w)))) continue;
    const best = parts.map((p) => {
      const here = words.filter((w) => p.low.includes(w) || p.head.includes(w));
      return { p, n: here.length * 12 + words.reduce((n, w) => n + (p.head.includes(w) ? 14 : 0) + Math.min(5, count(p.low, w)), 0) + (words.length > 1 ? (p.head.includes(whole) ? 70 : 0) + (p.low.includes(whole) ? 24 : 0) : p.head.trim() === whole ? 40 : 0), all: here.length };
    }).filter((x) => x.all).sort((a, b) => b.n - a.n);
    hits.push({ slug, title: c[1], cat: c[2], say: c[3], named: !!named?.named, score: (named?.score ?? 0) * 2 + (best[0]?.n ?? 0) + (best[0]?.all === words.length ? 20 : 0), parts: best.slice(0, 3).map(({ p }) => ({ id: p.id, heading: p.heading, bits: snippet(p.text, p.low, words) })) });
  }
  return hits.sort((a, b) => b.score - a.score);
}
