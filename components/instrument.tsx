"use client";

// Something that happens in stages, one stage at a time: a strip of boxes with a real figure in each,
// the figure of the stage in dots, and what it means. All stages lie in one grid cell, so stepping
// never moves the page.
import { useEffect, useState, type CSSProperties, type ReactNode } from "react";
import { Fx } from "./fx";

export interface Stage { name: string; box: string; figure: string; unit: string; title: string; body: ReactNode }
const STEP_MS = 2600;

export function Instrument({ stages, left, right, what }: { stages: readonly Stage[]; left: ReactNode; right: ReactNode; what: string }) {
  const [at, setAt] = useState(0), [play, setPlay] = useState(false), last = stages.length - 1;

  useEffect(() => {
    if (!play) return;
    const id = setTimeout(() => { setAt(at + 1); if (at + 1 >= last) setPlay(false); }, STEP_MS);
    return () => clearTimeout(id);
  }, [play, at, last]);

  const go = (i: number) => { setPlay(false); setAt(i); };
  return (
    <div className="ins fx rv" style={{ "--n": stages.length } as CSSProperties}><Fx />
      <div className="ins-h"><span>{left}</span>{right}</div>
      <ol className="ins-m">{stages.map((s, i) => <li key={s.name} className={i < at ? "was" : undefined}><button aria-current={i === at ? "step" : undefined} onClick={() => go(i)}><span>{s.name}</span><b>{s.box}</b></button></li>)}</ol>
      <div className="ins-b">
        {stages.map((s, i) => (
          <section key={s.name} className={i === at ? "on" : undefined} aria-label={s.name}>
            <div className="ins-f"><b className={`dm${s.figure.length > 6 ? " dm-s" : ""}`}>{s.figure}</b><span>{s.unit}</span></div>
            <div className="ins-t"><h3>{s.title}</h3>{s.body}</div>
          </section>
        ))}
      </div>
      <div className="ins-c">
        <button className="ins-p" aria-label={play ? "pause" : `play ${what}`} onClick={() => { if (!play && at === last) setAt(0); setPlay(!play); }}>{play ? "❚❚" : "▶"}</button>
        <button disabled={at === 0} onClick={() => go(at - 1)}>← back</button>
        <span className="ins-d" aria-hidden="true">{stages.map((s, i) => <i key={s.name} className={i === at ? "on" : i < at ? "was" : undefined} />)}</span>
        <span className="ins-n" aria-live={play ? "off" : "polite"}>{at + 1} / {stages.length} · {stages[at].name}</span>
        <button disabled={at === last} onClick={() => go(at + 1)}>next →</button>
      </div>
    </div>
  );
}
