import { BRAND } from "@/lib/brand.mjs";
import { sentences } from "@/lib/names.mjs";
import { Fx } from "../fx";
import { HeroStage } from "../hero-stage";
import { TICKER } from "@/lib/data/ticker";
import { PIPELINE } from "@/lib/data/roadmap";
import type { CSSProperties } from "react";
import Link from "next/link";
import { built, facts, kilo, num, toolCrates } from "@/lib/facts";
import { dots } from "../kit";
import { PUBLISHED, REPO } from "@/lib/links";
import { THEMES } from "@/lib/theme";
import { Ago, LivePackages } from "../live";

/** the hero frame: the ASCII glass cube, the headline and the four fact cells */
export function Hero() {
  return (
    <section className="hero-frame fx">
      <Fx />
      <HeroStage />
      <div className="hero-copy">
        <h1 className="h1">{sentences(BRAND.tagline).slice(0, 2).map((s, i) => <span key={s} className={`hl${i + 1}`}>{s}</span>)}</h1>
        <p className="sub" id="sub">xcyOS · ONE DESKTOP (oxcyde) · {PUBLISHED ? "SIGNED PACKAGES · FIRST TEST ISO" : "SIGNED PACKAGES NEXT · THEN THE ISO"} <span className="cur">█</span></p>
      </div>
      <div className="hero-cells">
        <div className="cell"><div className="k">base</div><div className="v">void glibc · runit · xbps</div></div>
        <div className="cell"><div className="k">desktop</div><div className="v">oxcyde · xcywm + xcysh</div></div>
        <div className="cell"><div className="k">kernel</div><div className="v">7.3.10 · bore · portable + zen</div></div>
        <div className="cell"><div className="k">state</div><div className="v"><span className="led dev" /><Link className="ul" href="/download"><LivePackages built={built.testing.packages.length} /> packages {PUBLISHED ? "on testing" : "in the lab"}</Link> · {PUBLISHED ? "first test image" : "none published yet"}</div></div>
      </div>
    </section>
  );
}

/** the live strip: the list twice, so the marquee loops without a seam */
export function Ticker() {
  const run = (k: string) => TICKER.map(([key, value]) => <span key={k + key}><b>{key}</b>{value}</span>);
  return (
    <div className="ticker-outer" aria-hidden="true">
      <span className="tk-l"><i className="tkd" />live</span>
      <div className="tk-m"><div className="ticker" id="ticker">{run("a")}{run("b")}</div></div>
    </div>
  );
}

/** the pitch and the telemetry card, then the numbers of the tree */
export function Brief() {
  const kernel = facts.lock.find((l) => l.k === "KERNEL_VERSION")!.v;
  const strip = [
    ["lines of Rust", kilo(facts.tree.rust), "/git"], ["tests", num(facts.testsAll), "/verify"], ["gates", facts.gates.length, "/verify#gates"], ["commands", facts.commands.length, "/oxcy"],
    ["kernels", 2, "/kernel"], ["installed", "2.8 GB", "/compare"], ["our programs", "74.4 MB", "/compare"], ["site themes", THEMES.length, "#theme"],
  ] as const;
  return (
    <section aria-labelledby="brief-h">
      <div className="brief">
        <div className="card brief-l fx rv">
          <Fx />
          <div className="k">xcyOS · os.xcy.cx · 0.1.0{PUBLISHED ? " TESTING" : ""} · <a className="ul" href={REPO}>xcyOS</a></div>
          <h2 className="brief-h" id="brief-h">A fast, quiet Linux on <span style={{ whiteSpace: "nowrap" }}>bare-metal</span> Void.</h2>
          <p className="desc">xcyOS is bare-metal Void Linux paired with one custom desktop built for it: <b>oxcyde</b>, uniting <b>xcywm</b> and <b>xcysh</b> in Rust over an endless 2D canvas. Every pixel has a single owner, with no idle redraws and no background polling. Underneath sit two tuned {kernel} kernels (linux-xcyos), a btrfs snapshot around every update, and one way in: signed packages.</p>
          <p className="brief-m">One tree. One desktop. One way to update.</p>
        </div>
        <div className="card brief-r fx rv" aria-label="system telemetry">
          <Fx />
          <div className="tel-hd"><span>xcyOS · 0.1.0</span><span>LIVE</span></div>
          <dl className="tel">
            <dt>base</dt><dd>void linux glibc · runit · stock xbps</dd>
            <dt>desktop</dt><dd><Link className="ul" href="/oxcyde">oxcyde</Link> · xcywm · xcysh · xcygreet</dd>
            <dt>kernel</dt><dd><Link className="ul" href="/kernel">7.3.10</Link> · portable + zen 4/5</dd>
            <dt>repo</dt><dd><Link className="ul" href="/download">{PUBLISHED ? "testing" : "first publish to come"}</Link> · <LivePackages built={built.testing.packages.length} /> packages, <Ago at={built.testing.date} /> · rsa-4096</dd>
            <dt>tool</dt><dd><Link className="ul" href="/oxcy">oxcy</Link> · {toolCrates.length} crates · std-only rust</dd>
            <dt>pipeline</dt><dd><span className="bar" aria-hidden="true"><i id="tel-bar" style={{ "--p": `${PIPELINE.pct}%` } as CSSProperties} /></span> <Link className="ul" href="/roadmap" id="tel-pipe">{PIPELINE.done} of {PIPELINE.all} steps done</Link></dd>
          </dl>
        </div>
      </div>
      <dl className="strip hm-s">{strip.map(([k, v, to]) => <div key={k}><dt>{k}</dt><dd className={dots(v)}>{to === "#theme" ? v : <Link href={to}>{v}</Link>}</dd></div>)}</dl>
    </section>
  );
}
