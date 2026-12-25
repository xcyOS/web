"use client";

// The source explorer: a file tree over the xcyOS repository, or the part of it that is shown, with a fuzzy filter, a
// language bar and coloured previews; every file links to itself on GitHub at the mirrored commit. The index is fetched only when the panel nears the viewport,
// previews come in chunks on demand, and nothing here runs per frame.
import { startTransition, useDeferredValue, useEffect, useRef, useState, type CSSProperties, type KeyboardEvent, type ReactNode } from "react";
import { Fx } from "./fx";
import { SOURCE, origin } from "@/lib/brand.mjs";
import { OPEN } from "@/lib/links";
import { RM, flip, idle } from "@/lib/dom";
import { buildModel, kb, previewHtml, visibleRows, type Model, type RepoIndex } from "@/lib/explorer";

/** a mirrored file on GitHub, at the commit the mirror was taken from */
function onGitHub(index: RepoIndex, path: string) {
  const r = index.repos.find((x) => (x.root ? path.startsWith(x.root + "/") : true)) ?? index.repos[0];
  const rel = r.root ? path.slice(r.root.length + 1) : path;
  return `${SOURCE}/blob/${r.sha}/${origin(rel).split("/").map(encodeURIComponent).join("/")}`;
}

const depth = (d: number) => ({ "--d": d }) as CSSProperties;

/** the matched letters of a filtered path, highlighted */
function Marked({ path, qs }: { path: string; qs: string }) {
  if (!qs) return path;
  const out: ReactNode[] = [];
  let i = 0, k = 0;
  for (const ch of path) {
    if (i < qs.length && ch.toLowerCase() === qs[i]) { out.push(<em key={k++}>{ch}</em>); i++; }
    else out.push(ch);
  }
  return out;
}

export function Explorer({ src, label, hint, repo, branch }: { src: string; label: string; hint: string; repo?: string; branch?: string }) {
  const [model, setModel] = useState<Model | null>(null);
  const [failed, setFailed] = useState(false);
  const [open, setOpen] = useState<ReadonlySet<string>>(new Set([""]));
  const [sel, setSel] = useState("README.md");
  const [cursor, setCursor] = useState(0);
  const [query, setQuery] = useState("");
  const [lang, setLang] = useState("");
  const [big, setBig] = useState(false);
  const [, setLoaded] = useState(0);                               // bumped when a preview chunk lands

  const root = useRef<HTMLDivElement>(null), treeEl = useRef<HTMLDivElement>(null), code = useRef<HTMLPreElement>(null);
  const input = useRef<HTMLInputElement>(null), xb = useRef<HTMLButtonElement>(null);
  const chunks = useRef(new Map<number, Promise<void>>());
  const follow = useRef(false);                                    // the next render scrolls the cursor row into view

  const qs = useDeferredValue(query).replace(/\s+/g, "").toLowerCase();
  const rows = model ? visibleRows(model, open, qs, lang) : [];
  const at = Math.min(cursor, Math.max(0, rows.length - 1));
  const file = model?.byPath.get(sel);

  // ---- lazy load: the index when the panel nears the viewport ----
  useEffect(() => {
    const io = new IntersectionObserver((es) => {
      if (!es.some((e) => e.isIntersecting)) return;
      io.disconnect();
      // the tree is built when the page is idle and rendered as a transition, which React can split
      // into short tasks: it used to land in one long task while the page was still loading
      fetch(src).then((r) => r.json() as Promise<RepoIndex>).then((index) => idle(() => {
        const m = buildModel(index);
        startTransition(() => {
          setModel(m);
          setOpen(new Set(["", ...index.repos.map((r) => r.root)]));
          setSel(index.readme);
        });
      })).catch(() => setFailed(true));
    }, { rootMargin: "900px 0px" });
    io.observe(root.current!);
    return () => io.disconnect();
  }, [src]);

  // ---- previews: one fetch per chunk, shared by every file in it; a failed fetch may be tried again ----
  const needs = !!file && file.chunk != null && file.preview === undefined;
  useEffect(() => {
    if (!model || !file || !needs) return;
    const n = file.chunk!, got = chunks.current;
    if (!got.has(n)) {
      got.set(n, fetch(new URL(model.index.chunks[n], new URL(src, location.href)))
        .then((r) => { if (!r.ok) throw new Error(String(r.status)); return r.json() as Promise<Record<string, string>>; })
        .then((m) => { for (const p in m) { const f = model.byPath.get(p); if (f) f.preview = m[p]; } })
        .catch(() => { got.delete(n); file.preview = null; file.chunk = -1; }));
    }
    void got.get(n)!.then(() => setLoaded((v) => v + 1));
  }, [model, file, needs, src]);

  useEffect(() => { if (code.current) code.current.scrollTop = 0; }, [sel]);
  useEffect(() => {
    if (!follow.current) return;
    follow.current = false;
    treeEl.current?.querySelector(".src-r.cur")?.scrollIntoView({ block: "nearest" });
  });

  // "/" focuses the filter while the panel is on screen
  useEffect(() => {
    const onKey = (e: globalThis.KeyboardEvent) => {
      if (e.key !== "/" || (e.target as Element).closest("input, textarea")) return;
      const r = root.current!.getBoundingClientRect();
      if (r.bottom < 0 || r.top > innerHeight) return;
      e.preventDefault(); input.current?.focus();
    };
    addEventListener("keydown", onKey);
    return () => removeEventListener("keydown", onKey);
  }, []);

  // ---- expand: the class changes in one step inside a FLIP, so the panel grows on the compositor ----
  const expand = (on: boolean) => {
    const el = root.current!;
    flip(el, () => { el.classList.toggle("big", on); });
    setBig(on);
    if (on) setTimeout(() => { const r = el.getBoundingClientRect(); if (r.bottom > innerHeight || r.top < 0) el.scrollIntoView({ behavior: RM ? "auto" : "smooth", block: "center" }); }, 480);
  };
  useEffect(() => {
    const wide = matchMedia("(min-width: 1280px)");
    const narrow = () => { if (!wide.matches && root.current?.classList.contains("big")) expand(false); };
    wide.addEventListener("change", narrow);
    return () => wide.removeEventListener("change", narrow);
  });

  const act = (i: number, how?: "open" | "close") => {
    const r = rows[i];
    if (!r) return;
    setCursor(i);
    if ("d" in r) {
      const next = new Set(open);
      if (how === "close" || (how !== "open" && open.has(r.d.path))) next.delete(r.d.path); else next.add(r.d.path);
      setOpen(next);
    } else setSel(r.f.path);
  };
  const onTreeKey = (e: KeyboardEvent) => {
    if (!rows.length) return;
    const k = e.key, r = rows[at];
    let to = at;
    if (k === "ArrowDown" || k === "j") to = Math.min(rows.length - 1, at + 1);
    else if (k === "ArrowUp" || k === "k") to = Math.max(0, at - 1);
    else if (k === "ArrowRight" && "d" in r) { e.preventDefault(); return act(at, "open"); }
    else if (k === "ArrowLeft" && "d" in r) { e.preventDefault(); return act(at, "close"); }
    else if (k === "Enter" || k === " ") { e.preventDefault(); return act(at); }
    else return;
    e.preventDefault(); follow.current = true; setCursor(to);
    const n = rows[to];
    if ("f" in n) setSel(n.f.path);
  };
  const onFilterKey = (e: KeyboardEvent) => {
    if (e.key === "ArrowDown" || e.key === "Enter") { e.preventDefault(); treeEl.current?.focus(); if (e.key === "Enter" && rows[0]) act(0); }
    else if (e.key === "Escape") setQuery("");
  };

  // ---- the open file ----
  let meta: ReactNode = null, body: { html: string } | { text: string } = { text: "" };
  if (file) {
    const facts = <><span className={`dot l-${file.lang[1]}`} /><span>{file.lang[0]}</span><span>{file.lines.toLocaleString("en")} lines</span><span>{kb(file.size)}</span></>;
    if (file.link) { meta = <span>symlink</span>; body = { html: `<span class=t-cm># subpackage link</span>\n${String(file.preview).replace(/[&<>]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;" })[c]!)}` }; }
    else if (needs) { meta = facts; body = { text: "loading preview…" }; }
    else if (file.chunk === -1) { meta = facts; body = { text: "preview unavailable" }; }
    else if (file.preview == null) { meta = facts; body = { text: "binary file" }; }
    else {
      const shown = file.preview.split("\n").length;
      meta = <>{facts}{file.lines > shown ? <span className="pv">preview · first {shown}</span> : null}</>;
      body = { html: previewHtml(file, file.preview) };
    }
  }
  if (OPEN && file && model) meta = <>{meta}<a className="src-gh" href={onGitHub(model.index, file.path)} target="_blank" rel="noopener">open on GitHub</a></>;
  const crumbs = sel.split("/");

  return (
    <div className="card src fx rv" id="src" ref={root} onKeyDown={(e) => { if (e.key === "Escape" && big) { expand(false); xb.current?.focus(); } }}>
      <Fx />
      <div className="src-h">
        <div className="src-id"><span className="mon-sig">REPO</span><a id="src-repo" href={repo} title={hint}><b>{label}</b></a><a className="src-br" href={branch} title="the commits on main">⎇ main</a></div>
        <label className="src-q"><span aria-hidden="true">/</span><input
          ref={input} id="src-q" type="search" placeholder="filter files" autoComplete="off" spellCheck={false} aria-label="filter files"
          value={query} onChange={(e) => { setQuery(e.target.value); setCursor(0); }} onKeyDown={onFilterKey}
        /></label>
        <button ref={xb} className="src-x" id="src-x" type="button" aria-pressed={big} aria-label={big ? "collapse explorer" : "expand explorer"} onClick={() => expand(!big)}>
          <i aria-hidden="true" /><span>{big ? "collapse" : "expand"}</span>
        </button>
      </div>
      <div className="src-b">
        <div className="src-tree" id="src-tree" role={model && rows.length ? "tree" : "group"} aria-label="repository files" tabIndex={0} ref={treeEl} onKeyDown={onTreeKey}>
          {!model ? <div className="src-wait">{failed ? "mirror unavailable" : "loading the repository…"}</div>
            : !rows.length ? <div className="src-wait">no file matches</div>
            : rows.map((r, i) => "d" in r ? (
              <div key={"d:" + r.d.path} className={`src-r dir${open.has(r.d.path) ? " op" : ""}${i === at ? " cur" : ""}`} role="treeitem" aria-expanded={open.has(r.d.path)} aria-selected={false} style={depth(r.depth)} onClick={() => act(i)}>
                <i className="tw" /><span className="n">{r.d.name}/</span><span className="z">{r.d.files}</span>
              </div>
            ) : (
              <div key={"f:" + r.f.path} className={`src-r f${r.f.path === sel ? " on" : ""}${i === at ? " cur" : ""}`} role="treeitem" aria-selected={r.f.path === sel} style={depth(r.depth)} onClick={() => act(i)}>
                <i className={`dot l-${r.f.lang[1]}`} /><span className="n">{r.flat ? <Marked path={r.f.path} qs={qs} /> : r.f.name}</span><span className="z">{r.f.link ? "link" : kb(r.f.size)}</span>
              </div>
            ))}
        </div>
        <div className="src-v">
          <div className="src-crumb" id="src-crumb">
            {model ? crumbs.map((s, i) => <CrumbPart key={i} last={i === crumbs.length - 1} first={i === 0}>{s}</CrumbPart>) : "README.md"}
          </div>
          <div className="src-meta" id="src-meta">{meta}</div>
          {"html" in body
            ? <pre className="src-code" id="src-code" role="region" tabIndex={0} aria-label="file preview" ref={code} dangerouslySetInnerHTML={{ __html: body.html }} />
            : <pre className="src-code" id="src-code" role="region" tabIndex={0} aria-label="file preview" ref={code}>{body.text}</pre>}
        </div>
      </div>
      <div className="src-f">
        <div className="src-langs" id="src-langs" role="group" aria-label="lines by language">
          {model ? <>
            <div className="bar">{model.langs.map((v) => <i key={v.k} className={`l-${v.c}`} style={{ flex: v.lines }} title={v.k} />)}</div>
            <div className="keys">
              {model.langs.slice(0, 7).map((v) => (
                <button key={v.k} className={lang === v.k ? "on" : ""} onClick={() => { setLang(lang === v.k ? "" : v.k); setCursor(0); }}>
                  <i className={`dot l-${v.c}`} />{v.k} <span>{((v.lines / model.total) * 100).toFixed(1)}%</span>
                </button>
              ))}
            </div>
          </> : null}
        </div>
        <div className="src-tot" id="src-tot">
          {model ? <><b>{model.files.length}</b>{OPEN ? null : <> of <b>{model.index.repos.reduce((n, r) => n + r.files, 0)}</b></>} files · <b>{model.total.toLocaleString("en")}</b> lines · {model.index.repos.length > 1 ? <><b>{model.index.repos.length}</b> repositories · </> : null}{model.index.date}</> : null}
        </div>
      </div>
    </div>
  );
}

function CrumbPart({ first, last, children }: { first: boolean; last: boolean; children: string }) {
  return <>{first ? null : <i>/</i>}{last ? <b>{children}</b> : <span>{children}</span>}</>;
}

