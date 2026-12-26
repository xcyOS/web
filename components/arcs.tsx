"use client";

import { useMemo, useState } from "react";
import { useLive } from "@/lib/live/client";
import type { Channel, Pkg } from "@/lib/live/types";

const W = 860, BASE = 176, GAP = 34, LEFT = (W - GAP * 22) / 2;

/** `name>=1.0` and the exact `name-1.0_1` both name a package */
const nameOf = (dep: string) => dep.replace(/[<>=].*$|-[^-<>=]+_\d+$/, "");

/** What needs what inside the channel: every package once on a line, an arc for every dependency.
    A package stands to the right of all it needs, so every arc reads right to left. */
export function Arcs({ initial }: { initial: Channel }) {
  const ch = useLive()?.testing ?? initial;
  const [at, setAt] = useState("oxcyde");
  const { row, arcs } = useMemo(() => {
    const by = new Map(ch.packages.map((p) => [p.name, p])), deep = new Map<string, number>();
    const inside = (p: Pkg) => p.deps.map(nameOf).filter((d) => by.has(d));
    const depth = (n: string): number => { if (!deep.has(n)) { deep.set(n, 0); deep.set(n, 1 + Math.max(-1, ...inside(by.get(n)!).map(depth))); } return deep.get(n)!; };
    const used = new Set(ch.packages.flatMap(inside));
    // packages nothing here needs, and which need nothing here, stand at the far right
    const key = (p: Pkg) => (depth(p.name) || used.has(p.name) ? depth(p.name) : 99);
    const row = ch.packages.toSorted((a, b) => key(a) - key(b) || a.name.localeCompare(b.name)).map((p) => p.name);
    return { row, arcs: ch.packages.flatMap((p) => inside(p).map((d) => [p.name, d] as const)) };
  }, [ch]);
  const x = (n: string) => LEFT + row.indexOf(n) * GAP * (22 / Math.max(22, row.length - 1));
  // everything the chosen package brings along, however far down
  const pull = new Set([at]);
  for (const n of pull) for (const [a, d] of arcs) if (a === n) pull.add(d);
  const users = arcs.filter(([, d]) => d === at).map(([a]) => a);
  const lit = (a: string) => pull.has(a), others = [...pull].filter((n) => n !== at);
  return (
    <div className="arc-w">
      <div className="scr" tabIndex={0} role="group" aria-label="dependencies inside the channel, scrolls sideways">
        <svg className="arc" viewBox={`0 0 ${W} 342`} role="img" aria-label={`${row.length} packages and ${arcs.length} dependencies between them; the list below names each one`}>
          {[false, true].map((on) => arcs.filter(([a]) => lit(a) === on).map(([a, d]) => {
            const x1 = x(a), x2 = x(d), r = Math.abs(x1 - x2) / 2;
            return <path key={a + d} className={on ? "on" : undefined} d={`M${x1} ${BASE - 6}A${r} ${Math.min(r, 160)} 0 0 0 ${x2} ${BASE - 6}`} />;
          }))}
          {row.map((n) => (
            <g key={n} className={n === at ? "at" : lit(n) ? "on" : undefined} onPointerEnter={() => setAt(n)} onClick={() => setAt(n)}>
              <rect x={x(n) - GAP / 2} y={BASE - 20} width={GAP} height="184" />
              <circle cx={x(n)} cy={BASE} r={n === at ? 5 : 3.5} />
              <text transform={`translate(${x(n) + 4} ${BASE + 16}) rotate(90)`}>{n}</text>
            </g>
          ))}
        </svg>
      </div>
      <p className="arc-t" aria-live="polite"><b>{at}</b> {others.length ? <>brings {others.join(", ")}</> : "needs none of the others"}{users.length ? <> · needed by {users.join(", ")}</> : null}</p>
    </div>
  );
}
