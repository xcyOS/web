"use client";

// One package on its way from the template to the disk, in five stages. Every figure is read from
// the channel's signed index.
import Link from "next/link";
import { useState, type CSSProperties, type ReactNode } from "react";
import { useLive } from "@/lib/live/client";
import type { Channel, Pkg } from "@/lib/live/types";
import { File } from "./file";
import { PUBLISHED, template } from "@/lib/links";
import { mb } from "@/lib/size";
import { ChannelBar, share } from "./channel-bar";
import { Instrument, type Stage } from "./instrument";

const STAGES = ["template", "build", "sign", "fetch", "install"] as const;

/** the 256 bits of a hash as 8 rows of dots: a full dot is a 1 */
function Bits({ hex }: { hex: string }) {
  const d = ["", ""];
  [...hex].forEach((h, i) => { for (let b = 0; b < 4; b++) { const n = i * 4 + b; d[(parseInt(h, 16) >> (3 - b)) & 1] += `M${(n % 32) * 10 + 5} ${(n >> 5) * 10 + 5}h0`; } });
  return <svg className="bits" viewBox="0 0 320 80" role="img" aria-label={`sha256 ${hex}, drawn as 256 bits`}><path className="b0" d={d[0]} /><path className="b1" d={d[1]} /></svg>;
}

const Few = ({ list, none }: { list: readonly string[]; none: string }) => <>{list.length ? list.slice(0, 6).map((x) => x.replace(/>=0$/, "")).join(" · ") : none}{list.length > 6 ? ` · and ${list.length - 6} more` : ""}</>;

export function Trace({ initial, fingerprint, repository }: { initial: Channel; fingerprint: string; repository: string }) {
  const ch = useLive()?.testing ?? initial;
  const [name, setName] = useState("xcywm");
  const p: Pkg = ch.packages.find((x) => x.name === name) ?? ch.packages[0];

  const all = ch.packages.reduce((a, x) => a + x.size, 0), file = `${p.name}-${p.ver}.x86_64.xbps`;
  const kin = ch.packages.filter((x) => x.src === p.src), [version, revision] = p.ver.split("_"), files = p.installed > 0;
  const ratio = files ? p.installed / p.size : 0;

  const boxes = [`r${revision}`, files ? mb(p.installed) : "a list", "256 bits", mb(p.size), `${p.deps.length} needed`];
  const stages: readonly (readonly [figure: string, unit: string, title: string, body: ReactNode])[] = [
    [version, `revision ${revision}`, "It starts as a template", <>
      <p>One text file names the source, its hash and the steps. The revision goes up with every change, or no machine would fetch it.</p>
      <dl className="tel"><dt>template</dt><dd><a className="ul" href={template(p.src)}>srcpkgs/{p.src}</a></dd><dt>gives</dt><dd><Few list={kin.map((x) => x.name)} none={p.name} /></dd><dt>licence</dt><dd>{p.license}</dd></dl>
    </>],
    [files ? `${ratio.toFixed(1)}×` : "0", files ? (ratio > 1.05 ? "smaller packed" : "too small to shrink") : "files of its own", "Built once, packed", <>
      <p>{files ? "xbps-src builds it in a clean root and packs what it installs. Both bars share one scale." : "This one carries no files. It is a list of packages that belong together, so one name installs them all."}</p>
      {files ? <ul className="wgt"><li><span className="wgt-n">on disk</span><span className="wgt-w">unpacked</span><span className="wgt-v">{mb(p.installed)}</span><i aria-hidden="true" style={{ "--p": p.installed / Math.max(p.installed, p.size) } as CSSProperties} /></li><li><span className="wgt-n">package</span><span className="wgt-w">zstd</span><span className="wgt-v">{mb(p.size)}</span><i aria-hidden="true" style={{ "--p": p.size / Math.max(p.installed, p.size) } as CSSProperties} /></li></ul> : <dl className="tel"><dt>names</dt><dd><Few list={p.deps} none="nothing" /></dd></dl>}
    </>],
    ["256", "bits, each one drawn", "Hashed and signed", <>
      <Bits hex={p.sha256} />
      <dl className="tel"><dt>sha256</dt><dd>{p.sha256.slice(0, 16)}…{p.sha256.slice(-8)} <button className="cp" data-copy={p.sha256}>copy</button></dd><dt>key</dt><dd>RSA-4096 · {fingerprint}</dd></dl>
    </>],
    [mb(p.size), `${share(p.size, all)} of the channel`, "Fetched from the channel", <>
      <p>{PUBLISHED ? "The whole testing channel" : "Everything the testing channel will hold"} is one bar. Each slice is a package, as wide as its bytes. Pick another one here.</p>
      <ChannelBar packages={ch.packages} lit={(x) => x === p} onPick={(x) => setName(x.name)} />
      <dl className="tel"><dt>file</dt><dd><File name={p.file}>{file}</File></dd><dt>beside it</dt><dd><File name={`${p.file}.sig2`}>.sig2</File>, checked before anything is unpacked</dd></dl>
    </>],
    [String(p.deps.length), p.deps.length === 1 ? "package it needs" : "packages it needs", "Installed, with a way back", <>
      <p>An update takes a snapshot before and after. If the machine then fails to start twice, <Link className="ul" href="/rollback">it goes back by itself</Link>.</p>
      <dl className="tel"><dt>needs</dt><dd><Few list={p.deps} none="nothing" /></dd><dt>programs</dt><dd><Few list={p.cmds} none="none of its own" /></dd><dt>on disk</dt><dd>{files ? mb(p.installed) : "nothing but its name"}</dd></dl>
    </>],
  ];

  return (
    <Instrument what="the five stages" stages={stages.map(([figure, unit, title, body], i): Stage => ({ name: STAGES[i], box: boxes[i], figure, unit, title, body }))}
      left={<>{repository} · {PUBLISHED ? "testing" : "first publish to come"} · {ch.packages.length} packages</>}
      right={<label><i className="led" aria-hidden="true" />locked on <select value={p.name} onChange={(e) => setName(e.target.value)} aria-label="package to follow">{ch.packages.map((x) => <option key={x.name}>{x.name}</option>)}</select></label>} />
  );
}
