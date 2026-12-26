"use client";

import { useState } from "react";
import type { Pkg } from "@/lib/live/types";
import { mb } from "@/lib/size";

export const kindOf = (p: Pkg) => (/^linux-xcyos/.test(p.name) ? "kernel" : /^oxcy(wm|sh|de|greet|files|play|view|shot)/.test(p.name) ? "desktop" : "system");
export const share = (part: number, whole: number) => { const v = (part / whole) * 100; return v < 0.01 ? "under 0.01%" : `${v.toFixed(v < 1 ? 2 : 1)}%`; };

/** The whole channel as one bar: every slice is a package, as wide as its bytes. The names and
    numbers are in the lists beside it, so the bar itself is for the eye and the pointer only. */
export function ChannelBar({ packages, lit, onPick }: { packages: readonly Pkg[]; lit: (p: Pkg) => boolean; onPick: (p: Pkg) => void }) {
  const [over, setOver] = useState<Pkg | null>(null);
  const sorted = packages.toSorted((a, b) => b.size - a.size), all = packages.reduce((a, p) => a + p.size, 0);
  const on = packages.filter(lit), shown = over ? [over] : on, whole = shown.length === packages.length, sum = shown.reduce((a, p) => a + p.size, 0);
  return (
    <div className="chb" onPointerLeave={() => setOver(null)}>
      <div className="chb-b" aria-hidden="true">
        {sorted.map((p) => <i key={p.name} className={`${kindOf(p)}${!whole && shown.includes(p) ? " on" : ""}`} style={{ flexGrow: p.size }} onPointerEnter={() => setOver(p)} onClick={() => onPick(p)} />)}
      </div>
      <p><b>{shown.length === 1 ? shown[0].name : `${shown.length} packages`}</b><span>{whole ? `${mb(all)}, each slice as wide as its bytes` : `${mb(sum)} · ${share(sum, all)} of ${mb(all)}`}</span></p>
    </div>
  );
}
