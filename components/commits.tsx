"use client";

// The commit list of main: subjects, bodies and sizes come with the page, newer commits from the live
// feed, and a diff is fetched only when somebody opens its commit.
import { useEffect, useMemo, useState } from "react";
import { OPEN, commit, treeAt } from "@/lib/links";
import { useLive } from "@/lib/live/client";
import { Ago } from "./live";

export interface Commit { sha: string; date: string; subject: string; body: string; files: number; add: number; del: number; areas: string[] }
/** `kept` is a file whose changes lib/live/cached.ts keeps back, for the names in them */
interface FileDiff { path: string; add: number; del: number; lines: string[]; kept: boolean }
const LONG = 400;
/** what lib/mask.mjs leaves of a subject that names something this site does not */
const UNTITLED = "(subject not shown)";

/** one file per "diff --git", without the header lines nobody reads */
function files(text: string): FileDiff[] {
  return text.split(/^diff --git /m).slice(1).map((part) => {
    const lines = part.split("\n"), path = /^\+\+\+ b\/(.*)$/m.exec(part)?.[1] ?? /^--- a\/(.*)$/m.exec(part)?.[1] ?? / b\/(.*)$/.exec(lines[0])?.[1] ?? lines[0];
    const at = lines.findIndex((l) => l.startsWith("@@")), body = at < 0 ? lines.filter((l) => /^(Binary|rename|similarity|new file|deleted)/.test(l)) : lines.slice(at);
    if (body.at(-1) === "") body.pop();
    return { path, add: body.filter((l) => l[0] === "+").length, del: body.filter((l) => l[0] === "-").length, lines: body, kept: at < 0 && lines[1]?.startsWith("(not shown here") };
  });
}

function File({ f, first, sha }: { f: FileDiff; first: boolean; sha: string }) {
  const [open, setOpen] = useState(first), [all, setAll] = useState(false);
  if (f.kept) return <p className="hint"><code style={{ textTransform: "none" }}>{f.path}</code>: this change is not shown here{OPEN ? <>, <a className="ul" href={commit(sha)}>read it on GitHub</a></> : null}</p>;
  const lines = all ? f.lines : f.lines.slice(0, LONG);
  return (
    <details open={open} onToggle={(e) => setOpen(e.currentTarget.open)}>
      <summary><span>{f.path}</span><span className="p">+{f.add}</span><span className="m">−{f.del}</span></summary>
      {open ? <pre tabIndex={0} aria-label={`Changes in ${f.path}`}>{lines.map((l, i) => <div key={i} className={l[0] === "+" ? "a" : l[0] === "-" ? "d" : l[0] === "@" ? "h" : undefined}>{l || " "}</div>)}</pre> : null}
      {open && f.lines.length > lines.length ? <button className="btn" onClick={() => setAll(true)}>show the other {f.lines.length - lines.length} lines</button> : null}
    </details>
  );
}

/** GitHub answers no diff for a commit of more files, such as the first one */
const DIFF_FILES = 1000;

/** the changes of one commit; `only` keeps those of one file or folder, `auto` reads them at once */
export function Diff({ sha, only, auto }: { sha: string; only?: string; auto?: boolean }) {
  const [got, setGot] = useState<{ files: FileDiff[]; cut: boolean; left: number } | "busy" | "failed" | null>(auto ? "busy" : null);
  const read = () => {
    fetch(OPEN ? `/api/commit/${sha}` : `/diffs/${sha}.diff`).then(async (r) => {
      if (!r.ok) throw new Error();
      const text = await r.text(), [, left, cut] = /^left (\d+) cut (\d+)\n/.exec(text) ?? [0, 0, 0];
      setGot({ files: files(text), cut: +cut > 0 || r.headers.get("X-Cut") === "1", left: +left });
    }).catch(() => setGot("failed"));
  };
  const load = () => { setGot("busy"); read(); };
  useEffect(() => { if (auto) read(); /* the list gives each commit a Diff of its own */ }, []); // eslint-disable-line react-hooks/exhaustive-deps
  const shown = got && typeof got === "object" ? got.files.filter((f) => !only || f.path === only || f.path.startsWith(`${only}/`)) : [];
  if (got && typeof got === "object") return <div className="dif">{shown.length ? null : <p className="hint">the part of this commit that is about this article is not shown here{OPEN ? <>; <a className="ul" href={commit(sha)}>see it on GitHub</a></> : null}</p>}{shown.map((f, i) => <File key={f.path + i} sha={sha} f={f} first={i === 0} />)}{got.cut ? <p className="hint">this one is too large to show whole{OPEN ? "; the rest is on GitHub" : null}</p> : null}{got.left && !only ? <p className="hint">{got.left} more {got.left === 1 ? "file" : "files"} changed; not every file is shown yet</p> : null}</div>;
  return <div className="eco-links"><button className="btn" onClick={load} disabled={got === "busy"}>{got === "busy" ? "reading…" : got === "failed" ? "it did not load, try again" : "show the changes"}</button><a className="btn" href={commit(sha)}>on GitHub</a></div>;
}

export function Commits({ initial }: { initial: Commit[] }) {
  const live = useLive()?.commits;
  const [q, setQ] = useState(""), [open, setOpen] = useState<string[]>([]);
  const list = useMemo(() => {
    const known = new Set(initial.map((c) => c.sha)), fresh = (live ?? []).filter((c) => !known.has(c.sha));
    return [...fresh.map((c) => ({ ...c, body: "", files: 0, add: 0, del: 0, areas: [] as string[] })), ...initial];
  }, [live, initial]);
  const words = q.toLowerCase().split(/\s+/).filter(Boolean);
  const rows = list.filter((c) => words.every((w) => `${c.sha} ${c.subject} ${c.body} ${c.areas.join(" ")}`.toLowerCase().includes(w)));
  const top = Math.max(...initial.map((c) => Math.cbrt(Math.min(c.add + c.del, 5000))));
  return (
    <div>
      <div className="fnd" role="search" aria-label="commits"><input type="search" aria-label="filter commits" placeholder="filter commits, e.g. installer or rollback" value={q} spellCheck={false} autoComplete="off" onChange={(e) => setQ(e.target.value)} /><span className="fnd-n" aria-live="polite">{rows.length} commits</span></div>
      {rows.map((c, i) => {
        const size = Math.cbrt(Math.min(c.add + c.del, 5000)) / top * 100, day = c.date.slice(0, 10), part = c.add + c.del ? c.add / (c.add + c.del) : 0;
        return (
          <div key={c.sha}>
            {day !== rows[i - 1]?.date.slice(0, 10) ? <p className="day">{day}</p> : null}
            <details className={/^Merge /.test(c.subject) ? "cm mg" : "cm"} onToggle={(e) => { const on = e.currentTarget.open; setOpen((o) => (on ? [...o, c.sha] : o.filter((s) => s !== c.sha))); }}>
              <summary><span className="cm-g" aria-hidden="true" /><code>{c.sha.slice(0, 7)}</code><span className="cm-s">{c.subject === UNTITLED ? `changes in ${c.areas.join(", ")}` : c.subject}<em>{c.areas.length ? `${c.areas.slice(0, 5).join(", ")} · ` : ""}<Ago at={c.date} /></em></span>
                <span className="cm-d" aria-hidden="true"><i style={{ width: `${size * part}%` }} /><i style={{ width: `${size * (1 - part)}%` }} /></span><span className="cm-c">{c.files ? `+${c.add.toLocaleString("en")} −${c.del.toLocaleString("en")}` : /^Merge /.test(c.subject) ? "merge" : "new"}</span></summary>
              {open.includes(c.sha) ? <div className="cm-b">{c.body ? <p className="msg">{c.body}</p> : null}{c.files ? <p className="hint">{c.files} files changed</p> : null}{c.files > DIFF_FILES ? <div className="eco-links"><span className="hint">too many to compare here</span><a className="btn" href={treeAt(c.sha)}>the tree as it was then</a></div> : <Diff sha={c.sha} />}</div> : null}
            </details>
          </div>
        );
      })}
    </div>
  );
}
