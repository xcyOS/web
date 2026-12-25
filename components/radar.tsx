"use client";

import type { CSSProperties } from "react";
import { MIRRORS } from "@/lib/data/mirrors";
import type { MirrorStatus } from "@/lib/live/types";

type Probe = MirrorStatus["probes"][number];
const C = 200, IN = 26, OUT = 176, RINGS = [10, 20, 50, 100, 200, 500, 1000, 2000, 5000];
const ORDER = ["europe", "asia", "oceania", "americas", "world"];

/** The mirrors around the server that asks them. The distance is the measured time, on a log scale;
    the angle only keeps a region together. A mirror that gave no answer has no distance and no dot. */
export function Radar({ by, sel, onPick, from }: { by: ReadonlyMap<string, Probe>; sel: string; onPick: (id: string) => void; from?: string }) {
  const list = MIRRORS.toSorted((a, b) => ORDER.indexOf(a[3]) - ORDER.indexOf(b[3]));
  const seen = list.flatMap(([id, , place], i) => { const p = by.get(id); return p?.ok ? [{ id, place, ms: p.ms, i }] : []; }).toSorted((a, b) => a.ms - b.ms);
  if (!seen.length) return <p className="desc">{by.size ? "No mirror has answered this server yet, so there is no distance to draw." : "Asking the mirrors…"}</p>;
  const lo = Math.log(Math.max(1, seen[0].ms * 0.8)), hi = Math.log(seen[seen.length - 1].ms * 1.05);
  const r = (ms: number) => IN + ((Math.log(ms) - lo) / (hi - lo)) * (OUT - IN);
  const xy = (i: number, ms: number) => { const a = (i / list.length) * Math.PI * 2 - Math.PI / 2; return [C + r(ms) * Math.cos(a), C + r(ms) * Math.sin(a)] as const; };
  const chosen = seen.find((m) => m.id === sel), near = seen[0], top = seen.slice(0, 6), most = top[top.length - 1].ms;
  return (
    <div className="rad">
      <svg viewBox="0 0 400 400" role="img" aria-label={`${seen.length} mirrors by answer time; the nearest is ${near.place} at ${near.ms} ms`}>
        {RINGS.filter((ms) => r(ms) > IN + 6 && r(ms) <= OUT + 4).map((ms) => <g key={ms}><circle className="rg" cx={C} cy={C} r={r(ms)} /><text x={C + 3} y={C - r(ms) - 3}>{ms} ms</text></g>)}
        {[near, ...(chosen && chosen !== near ? [chosen] : [])].map((m) => { const [x, y] = xy(m.i, m.ms); return <path key={m.id} className={m === near ? "nr" : "sl"} d={`M${C} ${C}L${x} ${y}`} />; })}
        <path className="me" d={`M${C - 6} ${C}h12M${C} ${C - 6}v12`} />
        {seen.map((m) => { const [x, y] = xy(m.i, m.ms); return <g key={m.id} className={`rd${m === near ? " nr" : ""}${m.id === sel ? " sl" : ""}`} onClick={() => onPick(m.id)}><title>{`${m.place}: ${m.ms} ms`}</title><circle className="hit" cx={x} cy={y} r="13" /><circle cx={x} cy={y} r={m === near ? 6 : 4} />{m.id === sel ? <circle className="ring" cx={x} cy={y} r="9" /> : null}</g>; })}
      </svg>
      <div>
        <div className="ins-f"><b className="dm">{near.ms} ms</b><span>nearest{from ? ` to ${from}` : ""}: {near.place}</span></div>
        <ul className="wgt">{top.map((m) => <li key={m.id}><span className="wgt-n">{m.place}</span><span className="wgt-w" /><span className="wgt-v">{m.ms} ms</span><i aria-hidden="true" style={{ "--p": m.ms / most } as CSSProperties} /></li>)}</ul>
        <p className="desc">Distance is the measured time, and twice as long is always the same step further out. The angle only keeps a region together. {MIRRORS.length - seen.length ? `${MIRRORS.length - seen.length} gave no answer and are not drawn.` : ""}</p>
      </div>
    </div>
  );
}
