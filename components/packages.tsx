"use client";

// The testing channel as its index stands now, or the last build before the first publish: sort, filter, open a package for its hash, its
// commands and what it needs. Starts from the reading the site was built with.
import { useMemo, useState, type CSSProperties } from "react";
import { useLive } from "@/lib/live/client";
import type { Channel, Later, Pkg } from "@/lib/live/types";
import { DOWNLOAD, PUBLISHED, commit, template } from "@/lib/links";
import { mb } from "@/lib/size";
import { ChannelBar, kindOf } from "./channel-bar";
import { File } from "./file";
import { Ago } from "./live";

type Sort = "name" | "size" | "installed";
const SORTS: readonly (readonly [Sort, string])[] = [["name", "package"], ["size", "download"], ["installed", "on disk"]];

function Row({ p, top, built }: { p: Pkg; top: number; built: boolean }) {
  const [open, setOpen] = useState(false);
  const { file } = p;
  return (
    <details className="pkg" onToggle={(e) => setOpen(e.currentTarget.open)}>
      <summary>
        <span className="pkg-n"><b>{p.name}</b><span>{p.desc}</span></span>
        <span className="pkg-v">{p.ver}</span>
        {/* a cube root, so a 5 KB package is still a bar beside a 170 MB one */}
        <span className="pkg-b" aria-hidden="true"><i style={{ "--p": Math.max(0.02, Math.cbrt(p.size / top)).toFixed(4) } as CSSProperties} /></span>
        <span className="pkg-z">{mb(p.size)}</span><span className="pkg-z">{mb(p.installed)}</span><span className="pkg-x" aria-hidden="true" />
      </summary>
      {open ? (
        <div className="pkg-d">
          <div className="eco-links">{PUBLISHED ? <><a className="btn" href={DOWNLOAD("testing", file)}>download .xbps</a><a className="btn" href={DOWNLOAD("testing", `${file}.sig2`)}>signature</a></> : null}{built ? <a className="btn" href={template(p.src)}>template</a> : null}</div>
          <dl className="tel">
            {/* the hash of a file nobody can fetch says nothing */}
            {PUBLISHED ? <><dt>sha256</dt><dd>{p.sha256} <button className="cp" data-copy={p.sha256}>copy</button></dd></> : null}
            <dt>licence</dt><dd>{p.license}</dd>
            {p.cmds.length ? <><dt>programs</dt><dd>{p.cmds.join(" · ")}</dd></> : null}
            <dt>needs</dt><dd>{p.deps.length ? p.deps.join(" · ") : "nothing"}</dd>
          </dl>
          {built ? null : <p className="hint">the tree does not build this one any more; it leaves the channel with the next publish</p>}
        </div>
      ) : null}
    </details>
  );
}

export function Packages({ initial, sources }: { initial: Channel; sources: string[] }) {
  const ch = useLive()?.testing ?? initial;
  const [q, setQ] = useState(""), [kind, setKind] = useState(""), [sort, setSort] = useState<Sort>("name");
  const top = useMemo(() => Math.max(...ch.packages.map((p) => p.size)), [ch]);
  const words = q.toLowerCase().split(/\s+/).filter(Boolean);
  const rows = ch.packages.filter((p) => (!kind || kindOf(p) === kind) && words.every((w) => `${p.name} ${p.desc} ${p.cmds.join(" ")}`.toLowerCase().includes(w)))
    .toSorted((a, b) => (sort === "name" ? a.name.localeCompare(b.name) : b[sort] - a[sort]));
  const total = rows.reduce((a, p) => a + p.size, 0);
  return (
    <div>
      <div className="fnd" role="search" aria-label="packages">
        <input type="search" aria-label="filter packages" placeholder="filter packages, e.g. kernel or xcywm" value={q} spellCheck={false} autoComplete="off" onChange={(e) => setQ(e.target.value)} />
        {["kernel", "desktop", "system"].map((k) => <button key={k} className="chip" aria-pressed={kind === k} onClick={() => setKind(kind === k ? "" : k)}>{k}<b>{ch.packages.filter((p) => kindOf(p) === k).length}</b></button>)}
        <span className="fnd-n" aria-live="polite">{rows.length} packages · {mb(total)}</span>
      </div>
      <ChannelBar packages={ch.packages} lit={(p) => rows.includes(p)} onPick={(p) => { setKind(""); setQ(p.name); }} />
      <div className="pkh"><button aria-pressed={sort === "name"} onClick={() => setSort("name")}>{SORTS[0][1]}</button><span>version</span><span />{SORTS.slice(1).map(([s, label]) => <button key={s} style={{ textAlign: "right" }} aria-pressed={sort === s} onClick={() => setSort(s)}>{label}</button>)}<span /></div>
      {rows.map((p) => <Row key={p.name} p={p} top={top} built={sources.includes(p.src)} />)}
      <p className="hint">{PUBLISHED ? "index of" : "an earlier build,"} <Ago at={ch.date} /> · {PUBLISHED ? "built from" : "from"} <a className="ul" href={commit(ch.commit)}>{ch.commit.slice(0, 7)}</a> · {PUBLISHED ? "every file has its .sig2 beside it" : "the downloads and their .sig2 come with the first publish"}</p>
    </div>
  );
}

/** the channels side by side, live */
export function Channels({ initial, later }: { initial: Channel; later: Later }) {
  const live = useLive(), out = PUBLISHED || !!live?.testing, t = live?.testing ?? initial, size = (c: Channel) => mb(c.packages.reduce((a, p) => a + p.size, 0)),
    s = live ? live.stable && { n: live.stable.packages.length, size: size(live.stable), date: live.stable.date } : later.stable, l = live ? live.ledger.releases : later.releases;
  return (
    <div className="chs">
      <div className={`ch${out ? " on" : ""}`}><span className={`led ${out ? "live" : "plan"}`} /><b>testing</b><span>{out ? "" : "waits for the first publish · "}{t.packages.length} packages{out ? "" : " so far"} · {size(t)}</span><em>{out ? "published" : "earlier build"} <Ago at={t.date} /></em></div>
      <div className={`ch${s ? " on" : ""}`}><span className={`led ${s ? "live" : "plan"}`} /><b>stable</b><span>{s ? `${s.n} packages · ${s.size}` : "nothing promoted yet"}</span><em>{s ? <>published <Ago at={s.date} /></> : "what installs will follow"}</em></div>
      <div className={`ch${l.length ? " on" : ""}`}><span className={`led ${l.length ? "live" : "plan"}`} /><b>ledger</b><span>{l.length ? `${l.length} frozen release${l.length > 1 ? "s" : ""}, newest ${l[0].tag}` : "no frozen release yet"}</span><em>one line per release, forever</em></div>
    </div>
  );
}

/** the source bundles that sit beside the GPL packages */
export function Sources({ initial }: { initial: Channel }) {
  const t = useLive()?.testing ?? initial;
  return <dl className="tel cl">{t.sources.map((f) => <div key={f.file} className="tel-r"><dt><File name={f.file} className="">{f.shown}</File></dt><dd>{mb(f.size)}</dd></div>)}</dl>;
}
