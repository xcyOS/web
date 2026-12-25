"use client";

// Void's mirrors on a map and in a list. The measurements are made by this site's server (a browser
// may not read another host's headers), so the time shown is from there, not from the reader.
import { useMemo, useState } from "react";
import { AT, MIRRORS, type Region } from "@/lib/data/mirrors";
import { LAND, LAND_SIZE, LAND_STEP } from "@/lib/data/land";
import { useMirrors } from "@/lib/live/client";
import type { MirrorStatus } from "@/lib/live/types";
import { Ago } from "./live";
import { Radar } from "./radar";

type Probe = MirrorStatus["probes"][number];
const REGIONS: readonly Region[] = ["world", "europe", "americas", "asia", "oceania"];
const [W, H] = LAND_SIZE;
const x = (lon: number) => (lon + 180) / LAND_STEP - 0.5, y = (lat: number) => (80 - lat) / LAND_STEP;
const HOUR = 3_600_000;
/** hours a mirror's index is older than the default's; an hour is the usual copy interval */
const lag = (p: Probe, ref?: Probe) => (ref?.modified && p.modified ? Math.max(0, (Date.parse(ref.modified) - Date.parse(p.modified)) / HOUR) : 0);
const state = (p?: Probe, ref?: Probe) => (!p ? "" : !p.ok ? "bad" : lag(p, ref) > 24 ? "old" : "ok");
const says = (p?: Probe, ref?: Probe) => {
  if (!p) return "asking…";
  if (!p.ok) return p.code ? `answered ${p.code}` : "no answer";
  if (!p.modified || !ref?.modified) return "up";
  const h = lag(p, ref);
  return h < 1 ? "in step" : h < 48 ? `${Math.round(h)} h behind` : `${Math.round(h / 24)} d behind`;
};

export function Mirrors() {
  const status = useMirrors();
  const [region, setRegion] = useState<Region | "">(""), [sel, setSel] = useState("default"), [copied, setCopied] = useState("");
  const by = useMemo(() => new Map(status?.probes.map((p) => [p.id, p])), [status]);
  const ref = by.get("default");
  const rank = (id: string) => { const p = by.get(id); return !p ? 0 : p.ok ? p.ms : 1e6; };
  const rows = MIRRORS.filter((m) => !region || m[3] === region).toSorted((a, b) => rank(a[0]) - rank(b[0]));
  const up = status?.probes.filter((p) => p.ok).length ?? 0, late = status?.probes.filter((p) => p.ok && lag(p, ref) > 24).length ?? 0;
  const at = MIRRORS.find((m) => m[0] === sel) ?? MIRRORS[0], where = AT[at[0]], probe = by.get(at[0]);
  const lines = `sudo mkdir -p /etc/xbps.d\nsudo cp /usr/share/xbps.d/*-repository-*.conf /etc/xbps.d/\nsudo sed -i 's|https://repo-default.voidlinux.org|${at[1]}|g' /etc/xbps.d/*-repository-*.conf\nsudo xbps-install -S`;
  const copy = (id: string, text: string) => navigator.clipboard.writeText(text).then(() => { setCopied(id); setTimeout(() => setCopied(""), 1400); }, () => {});
  return (
    <>
      <div className="card fx">
        <div className="tn-h"><span className="mon-sig">VOID&apos;S MIRRORS // THE BASE SYSTEM</span><span className="k" aria-live="polite">{status ? <>{up} of {MIRRORS.length} answering{late ? `, ${late} more than a day behind` : ""} · asked {status.from ? `from ${status.from}, ` : ""}<Ago at={status.at} /></> : "asking all of them…"}</span></div>
        <svg className="map" viewBox={`0 0 ${W} ${H - 2}`} role="group" aria-label="World map of the mirrors, coloured by whether they answer">
          <path className="land" d={LAND} />
          {where && AT.fi ? <path className="wire" d={`M${x(AT.fi[0])} ${y(AT.fi[1])}Q${(x(AT.fi[0]) + x(where[0])) / 2} ${Math.min(y(AT.fi[1]), y(where[1])) - 8} ${x(where[0])} ${y(where[1])}`} /> : null}
          {MIRRORS.map(([id, , place]) => {
            const p = AT[id];
            if (!p) return null;
            return <g key={id} className={`dotm ${state(by.get(id), ref)}${id === sel ? " sel" : ""}`} onClick={() => setSel(id)}><title>{`${place}: ${says(by.get(id), ref)}`}</title><circle cx={x(p[0])} cy={y(p[1])} r=".85" />{id === sel ? <circle className="ring" cx={x(p[0])} cy={y(p[1])} r="2" /> : null}<circle cx={x(p[0])} cy={y(p[1])} r="2.2" style={{ fill: "transparent" }} /></g>;
          })}
          {where ? <text x={x(where[0]) > W - 34 ? x(where[0]) - 3 : x(where[0]) + 3} y={y(where[1]) - 1.6} textAnchor={x(where[0]) > W - 34 ? "end" : "start"}>{at[2]}</text> : <text x="3" y={H - 5}>{at[2]}: everywhere at once</text>}
        </svg>
        <div className="use">
          <div><p className="desc"><b>{at[2]}</b> <span className="soft">tier {at[4]}{at[5] ? `, ${at[5]}` : ""}</span></p><p className="hint" style={{ margin: "2px 0 0" }}>{says(probe, ref)}{probe?.ok ? ` · ${probe.ms} ms` : ""}</p></div>
          <button className="btn" onClick={() => copy("use", lines)}>{copied === "use" ? "copied" : "copy the switch"}</button>
        </div>
        <pre className="pre" tabIndex={0} aria-label={`Commands to use ${at[2]}`}>{lines}</pre>
      </div>
      <div className="card fx">
        <div className="tn-h"><span className="mon-sig">HOW FAR AWAY // IN TIME</span><span className="k">pick a dot</span></div>
        <Radar by={by} sel={sel} onPick={setSel} from={status?.from} />
      </div>
      <div className="card fx">
        <div className="fnd">
          <button className="chip" aria-pressed={!region} onClick={() => setRegion("")}>all<b>{MIRRORS.length}</b></button>
          {REGIONS.map((r) => <button key={r} className="chip" aria-pressed={region === r} onClick={() => setRegion(region === r ? "" : r)}>{r}<b>{MIRRORS.filter((m) => m[3] === r).length}</b></button>)}
          <span className="fnd-n">fastest answer first</span>
        </div>
        {rows.map(([id, url, place, , tier, note]) => {
          const p = by.get(id);
          return (
            <div key={id} className={`mir${id === sel ? " sel" : ""}`}>
              <span className={`st ${state(p, ref)}`} aria-hidden="true" />
              <span><b>{place}</b><em>tier {tier}{note ? ` · ${note}` : ""}</em></span>
              <a href={`${url}/`} rel="nofollow">{url.replace(/^https:\/\//, "")}</a>
              <span className="ms">{p?.ok ? `${p.ms} ms` : "–"}</span>
              <em>{says(p, ref)}</em>
              <button className="chip" aria-pressed={id === sel} onClick={() => setSel(id)}>{id === sel ? "chosen" : "choose"}</button>
            </div>
          );
        })}
      </div>
    </>
  );
}
