// The wiki as the pages see it: made by scripts/wiki.mjs before every build.
import "server-only";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import raw from "../.wiki/index.json";

export type Kind = "guide" | "document" | "list" | "decision";
export interface Entry { slug: string; title: string; say: string; cat: string; kind: Kind; words: number; in: number; out: number; date: string; changes: number; lang?: string; of?: string; id?: string; made?: string; status?: string }
export type Change = [sha: string, date: string, subject: string, add: number, del: number];
export type Brief = [slug: string, title: string];
export interface Article { html: string; toc: { id: string; t: string; d: number }[]; log: Change[]; first: string; cut: number; path: string; own: string; line: number; box: [string, string][]; status: string; by: string; langs: [string, string, string][]; back: Brief[]; near: Brief[]; prev: Brief | null; next: Brief | null }

export const wiki = raw as unknown as { cards: string; search: string; sha: string; date: string; left: number; links: number; matrix: number[][]; cats: [id: string, name: string, say: string][]; list: Entry[] };
/** the articles in the site's language, in reading order */
export const articles = wiki.list.filter((a) => !a.lang);
export const entry = (slug: string) => wiki.list.find((a) => a.slug === slug);
export const inCat = (cat: string) => articles.filter((a) => a.cat === cat);
export const catName = (cat: string) => wiki.cats.find(([c]) => c === cat)![1];
/** one article; only read while the pages are built, the files are not part of the server */
export const article = (slug: string) => JSON.parse(readFileSync(join(process.cwd(), ".wiki/pages", `${slug}.json`), "utf8")) as Article;

/** pages that are made from the articles rather than being one: [name in the address, title, say] */
export const SPECIAL = [
  ["all", "All articles", "Every article from A to Z."],
  ["categories", "Categories", "Every article by what it is about."],
  ["recent", "Recent changes", "The commits that changed an article, newest first."],
  ["statistics", "Statistics", "What the wiki holds, and how it hangs together."],
  ["random", "Random article", "Somewhere you did not mean to go."],
  ["search", "Search", "Every sentence of every article."],
] as const;
export const KINDS: Record<Kind, string> = { guide: "guide, written for this wiki", document: "document of the repository", list: "list, made from the source code", decision: "entry of the decision log" };
export const minutes = (words: number) => Math.max(1, Math.round(words / 220));
