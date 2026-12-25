// The building blocks of the section pages. Everything here is rendered on the server and ships no
// script; what moves on a page is moved by lib/effects.ts. Long lists are written as one HTML string,
// so React has nothing to hydrate in them.
import Link from "next/link";
import type { CSSProperties, ReactNode } from "react";
import { AsciiArt } from "./ascii-art";
import { Fx } from "./fx";
import { PageEffects } from "./page-effects";
import { shownDoc } from "@/lib/shown.mjs";
import { DEEPER, GROUPS, PAGES, pageAt } from "@/lib/pages";

export const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]!);
/** escaped text with `code` spans */
export const rich = (s: string) => esc(s).replace(/`([^`]+)`/g, "<code>$1</code>");
export const Html = ({ html, className, id }: { html: string; className?: string; id?: string }) => <div className={className} id={id} tabIndex={/\b(pre|scr)\b/.test(className ?? "") ? 0 : undefined} dangerouslySetInnerHTML={{ __html: html }} />;
const vars = (v: Record<string, string | number>) => v as CSSProperties;

export type Fact = readonly [label: string, value: ReactNode];

/** a short figure is drawn in dots; a longer value, or one with a part of its own, stays in the text face */
export const dots = (v: ReactNode) => ((typeof v === "number" || typeof v === "string") && /^[\d.,]+( ?[kMGB%]{1,2})?$/.test(String(v)) && String(v).length < 8 ? "dm" : undefined);

/** a section page: where you are, what it is about, its numbers, the content, and the way on */
export function Page({ path, facts, jump, children }: { path: string; facts: readonly Fact[]; jump?: readonly (readonly [string, string])[]; children: ReactNode }) {
  const page = pageAt(path), i = PAGES.indexOf(page), prev = PAGES[i - 1], next = PAGES[i + 1] ?? PAGES[0];
  const deeper = (DEEPER[path] ?? []).filter(([slug]) => shownDoc(slug));
  return (
    <main className="wrap page">
      <header className="ph0">
        <AsciiArt art={page.path as `/${string}`} className="emb" />
        <nav className="crumb" aria-label="breadcrumb"><Link href="/">xcyOS</Link><i>/</i><span>{GROUPS.find(([g]) => g === page.group)![1]}</span><i>/</i><b aria-current="page">{page.name}</b></nav>
        <h1 className="ph0-t">{page.title}<i className="cur" aria-hidden="true">█</i></h1>
        <p className="ph0-l">{page.lead}</p>
        <dl className="strip">{facts.map(([k, v]) => <div key={k}><dt>{k}</dt><dd className={dots(v)}>{v}</dd></div>)}</dl>
        {jump ? <nav className="jump" aria-label="on this page">{jump.map(([id, label]) => <a key={id} href={`#${id}`}>{label}</a>)}</nav> : null}
      </header>
      {children}
      {deeper.length ? <nav className="deep" aria-label="in the wiki"><span>in the wiki</span>{deeper.map(([slug, text]) => <Link key={slug} href={`/wiki/${slug}`} prefetch={false}>{text}</Link>)}</nav> : null}
      <nav className="pn" aria-label="other sections">
        {prev ? <Link className="pn-a" href={prev.path}><span className="k">← before</span><b>{prev.name}</b><span>{prev.hint}</span></Link> : <Link className="pn-a" href="/"><span className="k">← back</span><b>the front page</b><span>the short version</span></Link>}
        <Link className="pn-a pn-n" href={next.path}><span className="k">next →</span><b>{next.name}</b><span>{next.hint}</span></Link>
      </nav>
      <p className="pn-d"><span>{i + 1} / {PAGES.length} · {page.name}</span><i aria-hidden="true">{PAGES.map((p, k) => <b key={p.path} className={k === i ? "on" : k < i ? "was" : undefined} />)}</i></p>
      <PageEffects />
    </main>
  );
}

/** a heading inside a page */
export function Sub({ id, children, note }: { id: string; children: string; note?: ReactNode }) {
  return <h2 className="sech rv" id={id}><b className="sx">{children}</b>{note ? <em>{note}</em> : null}</h2>;
}

/** the framed card every page is made of */
export function Card({ sig, k, wide, className = "", children, id }: { sig?: string; k?: ReactNode; wide?: boolean; className?: string; children: ReactNode; id?: string }) {
  return (
    <div className={`card tn${wide ? " tn-w" : ""} fx rv ${className}`} id={id}><Fx />
      {sig ? <div className="tn-h"><span className="mon-sig">{sig}</span>{k ? <span className="k">{k}</span> : null}</div> : null}
      {children}
    </div>
  );
}

/** horizontal bars: [name, what, value, shown value, tone?] */
export function Bars({ rows, max }: { rows: readonly (readonly [string, string, number, string, string?])[]; max?: number }) {
  const top = max ?? Math.max(...rows.map((r) => r[2]));
  return <ul className="wgt">{rows.map(([name, what, v, shown, tone]) => <li key={name} className={tone}><span className="wgt-n">{name}</span><span className="wgt-w">{what}</span><span className="wgt-v">{shown}</span><i aria-hidden="true" style={vars({ "--p": v / top })} /></li>)}</ul>;
}

/** one bar cut into shares, with its legend: [label, value, tone class] */
export function Split({ parts, unit = "" }: { parts: readonly (readonly [string, number, string])[]; unit?: string }) {
  return (
    <div className="split">
      <div className="split-b" aria-hidden="true">{parts.map(([l, v, c]) => <i key={l} className={c} style={{ flex: v }} />)}</div>
      <ul>{parts.map(([l, v, c]) => <li key={l}><i className={`dot ${c}`} aria-hidden="true" />{l} <b>{v.toLocaleString("en")}{unit}</b></li>)}</ul>
    </div>
  );
}

/** steps in order, joined by a line a light runs along: [title, text, note?] */
export function Flow({ steps, label }: { steps: readonly (readonly [string, ReactNode, string?])[]; label: string }) {
  return (
    <ol className="flow" aria-label={label} style={vars({ "--n": steps.length })}>
      {steps.map(([t, text, note], i) => <li key={t} style={vars({ "--i": i })}><i aria-hidden="true" /><b>{t}</b><span>{text}</span>{note ? <em>{note}</em> : null}</li>)}
    </ol>
  );
}

/** one start, two ways on from it: the steps both share, then a lane for each [name, steps, tone] */
export function Fork({ shared, lanes, label }: { shared: readonly string[]; lanes: readonly (readonly [string, readonly string[], "ok" | "bad"])[]; label: string }) {
  return (
    <div className="fork" role="group" aria-label={label}>
      <ol>{shared.map((s) => <li key={s}>{s}</li>)}</ol>
      <div>{lanes.map(([name, steps, tone]) => <section key={name} className={tone}><h3>{name}</h3><ol>{steps.map((s) => <li key={s}>{s}</li>)}</ol></section>)}</div>
    </div>
  );
}

/** slabs on top of each other: [name, text, whose, tone] */
export function Layers({ rows }: { rows: readonly (readonly [string, ReactNode, string, "ours" | "base" | "both"])[] }) {
  return <ol className="slabs">{rows.map(([n, t, who, tone], i) => <li key={n} className={tone} style={vars({ "--i": i })}><b>{n}</b><span>{t}</span><em>{who}</em></li>)}</ol>;
}

/** a table as one string: heads, rows of ready HTML cells; phones read it as labelled rows */
export function table(heads: readonly string[], rows: readonly (readonly string[])[], cls = "", rowAttr?: (i: number) => string) {
  return `<table class="grd ${cls}"><thead><tr>${heads.map((h) => `<th scope="col">${esc(h)}</th>`).join("")}</tr></thead><tbody>${rows.map((r, i) => `<tr${rowAttr ? " " + rowAttr(i) : ""}>${r.map((c, k) => (k ? `<td data-k="${esc(heads[k])}">${c}</td>` : `<th scope="row">${c}</th>`)).join("")}</tr>`).join("")}</tbody></table>`;
}
/** a link, or the bare text when there is nowhere to go */
export const link = (href: string | undefined, text: string, cls = "ul") => (href ? `<a${cls ? ` class="${cls}"` : ""} href="${esc(href)}">${esc(text)}</a>` : esc(text));

const at = (href: string | undefined) => (href ? ` href="${esc(href)}"` : "");
/** squarified treemap of nested sizes, as an SVG string */
export function treemap(dirs: readonly { k: string; n: number; kids?: readonly { k: string; n: number }[] }[], w: number, h: number, href: (path: string) => string | undefined) {
  type R = { x: number; y: number; w: number; h: number };
  const lay = <T extends { n: number }>(items: readonly T[], r: R): (T & R)[] => {
    const out: (T & R)[] = [], rest = items.filter((d) => d.n > 0);
    let { x, y, w, h } = r, sum = rest.reduce((a, d) => a + d.n, 0), i = 0;
    while (i < rest.length && w > 0.5 && h > 0.5) {
      const side = Math.min(w, h), k = (w * h) / sum;
      let row: T[] = [], s = 0, worst = Infinity;
      for (let j = i; j < rest.length; j++) {
        const a = [...row, rest[j]], t = s + rest[j].n, thick = (t * k) / side, bad = Math.max(...a.map((d) => { const l = (d.n * k) / thick; return Math.max(l / thick, thick / l); }));
        if (bad > worst) break;
        row = a; s = t; worst = bad;
      }
      const thick = (s * k) / side;
      let at = 0;
      for (const d of row) { const l = (d.n * k) / thick; out.push({ ...d, ...(w >= h ? { x, y: y + at, w: thick, h: l } : { x: x + at, y, w: l, h: thick }) }); at += l; }
      if (w >= h) { x += thick; w -= thick; } else { y += thick; h -= thick; }
      sum -= s; i += row.length;
    }
    return out;
  };
  const f = (v: number) => v.toFixed(1), kl = (n: number) => (n >= 1000 ? `${(n / 1000).toFixed(n < 1e4 ? 1 : 0)}k` : String(n));
  let out = "";
  lay(dirs, { x: 0, y: 0, w, h }).forEach((d, i) => {
    const kids = d.kids?.length && d.w > 60 && d.h > 40 ? lay(d.kids, { x: d.x + 2, y: d.y + 17, w: d.w - 4, h: d.h - 19 }) : [];
    out += `<a${at(href(d.k))} class="tm-d t${i % 6}"><title>${esc(d.k)}: ${d.n.toLocaleString("en")} lines</title><rect x="${f(d.x + 1)}" y="${f(d.y + 1)}" width="${f(Math.max(0, d.w - 2))}" height="${f(Math.max(0, d.h - 2))}"/>${d.w > 46 && d.h > 14 ? `<text x="${f(d.x + 6)}" y="${f(d.y + 13)}">${esc(d.k)}${d.w > 110 ? ` <tspan>${kl(d.n)}</tspan>` : ""}</text>` : ""}</a>`;
    kids.forEach((c, j) => { out += `<a${at(href(`${d.k}/${c.k}`))} class="tm-c t${i % 6}" style="--o:${(0.34 - Math.min(j, 6) * 0.04).toFixed(2)}"><title>${esc(d.k)}/${esc(c.k)}: ${c.n.toLocaleString("en")} lines</title><rect x="${f(c.x + 1)}" y="${f(c.y + 1)}" width="${f(Math.max(0, c.w - 2))}" height="${f(Math.max(0, c.h - 2))}"/>${c.w > c.k.length * 6.4 + 10 && c.h > 16 ? `<text x="${f(c.x + 6)}" y="${f(c.y + 14)}">${esc(c.k)}</text>` : ""}${c.w > 60 && c.h > 34 ? `<text class="tm-n" x="${f(c.x + 6)}" y="${f(c.y + 27)}">${kl(c.n)}</text>` : ""}</a>`; });
  });
  return `<svg class="tm" viewBox="0 0 ${w} ${h}" role="group" aria-label="lines of code by folder">${out}</svg>`;
}

/** a layered graph of crates: each crate stands one row above everything it uses */
export function crateGraph(crates: readonly { name: string; n: number; deps: readonly string[] }[], strip: string, w = 820) {
  const by = new Map(crates.map((c) => [c.name, c])), depth = new Map<string, number>();
  const level = (n: string): number => { if (!depth.has(n)) { depth.set(n, 0); depth.set(n, 1 + Math.max(-1, ...by.get(n)!.deps.filter((d) => by.has(d)).map(level))); } return depth.get(n)!; };
  crates.forEach((c) => level(c.name));
  const top = Math.max(...depth.values()), rowH = 74, h = (top + 1) * rowH + 4, at = new Map<string, [number, number, number]>();
  let nodes = "";
  for (let l = 0; l <= top; l++) {
    const row = crates.filter((c) => depth.get(c.name) === l).sort((a, b) => a.name.localeCompare(b.name)), cell = w / row.length;
    row.forEach((c, i) => {
      const label = c.name === strip.slice(0, -1) ? c.name : c.name.replace(strip, ""), bw = Math.min(cell - 6, Math.max(64, label.length * 7.4 + 18)), x = cell * i + cell / 2, y = (top - l) * rowH + 22;
      at.set(c.name, [x, y, bw]);
      nodes += `<g class="cg-n"><title>${esc(c.name)}: ${c.n.toLocaleString("en")} lines</title><rect x="${(x - bw / 2).toFixed(1)}" y="${y - 17}" width="${bw.toFixed(1)}" height="34"/><text x="${x.toFixed(1)}" y="${y - 2}">${esc(label)}</text><text class="cg-l" x="${x.toFixed(1)}" y="${y + 11}">${(c.n / 1000).toFixed(1)}k</text></g>`;
    });
  }
  let edges = "";
  for (const c of crates) for (const d of c.deps) {
    const a = at.get(c.name), b = at.get(d);
    if (a && b) edges += `<path d="M${a[0].toFixed(1)} ${a[1] + 17}C${a[0].toFixed(1)} ${a[1] + 44} ${b[0].toFixed(1)} ${b[1] - 44} ${b[0].toFixed(1)} ${b[1] - 17}"/>`;
  }
  return `<svg class="cg" viewBox="0 0 ${w} ${h}" role="img" aria-label="which crate uses which">${edges}${nodes}</svg>`;
}

/** the command lines with a copy button; the button is wired in lib/effects.ts */
export function Cmd({ children, label }: { children: string; label?: string }) {
  return <div className="cmd fx"><Fx /><span className="ps">$</span><span className="cx" tabIndex={0} aria-label={label ?? "command, scrolls sideways"}> {children}</span><button className="cp">copy</button></div>;
}
