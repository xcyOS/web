import { Fx } from "../chrome";
import { HeroStage } from "../hero-stage";
import { TICKER } from "@/lib/data/ticker";
import { PIPELINE } from "@/lib/data/roadmap";
import type { CSSProperties } from "react";

/** the hero frame: the ASCII glass cube, the headline and the four fact cells */
export function Hero() {
  return (
    <section className="hero-frame fx">
      <Fx />
      <HeroStage />
      <div className="hero-copy">
        <h1 className="h1"><span className="hl1">atomic <a className="vl" href="https://voidlinux.org/" target="_blank" rel="noopener" title="Void Linux">void</a>.</span><span className="hl2">zero overhead.</span></h1>
        <p className="sub" id="sub">xcyOS · TWO IMAGES · LAB FIRST · HARDWARE NEXT<span className="cur">█</span></p>
      </div>
      <div className="hero-cells">
        <div className="cell"><div className="k">atomic core</div><div className="v">void glibc · snapshot rollback</div></div>
        <div className="cell"><div className="k">init</div><div className="v">runit · elogind · turnstile</div></div>
        <div className="cell"><div className="k">wayland</div><div className="v">syndr · niri · hyprland · mango · labwc</div></div>
        <div className="cell"><div className="k">state</div><div className="v"><span className="led dev" />installs in the lab · hardware next</div></div>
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

/** the pitch and the telemetry card; the pipeline bar is the share of done roadmap steps */
export function Brief() {
  return (
    <section className="brief" aria-labelledby="brief-h">
      <div className="card brief-l fx rv">
        <Fx />
        <div className="k">lab build · december 2026</div>
        <h2 className="brief-h" id="brief-h">Atomic safety at <span style={{ whiteSpace: "nowrap" }}>bare-metal</span> Void speed.</h2>
        <p className="desc">xcyOS strips away legacy bloat and couples Void Linux&apos;s lean <code>runit</code> architecture with snapshot rollback on every update. Tuned for low-latency Wayland compositing and instant state recovery, it lets you push your system to the bleeding edge without risking breakage.</p>
        <p className="brief-m">Break nothing. Optimize everything.</p>
      </div>
      <div className="card brief-r fx rv" aria-label="system telemetry">
        <Fx />
        <div className="tel-hd"><span>xcyOS · LAB BUILD</span><span>ATOMIC FOUNDATION</span></div>
        <dl className="tel">
          <dt>arch</dt><dd>void linux glibc · zero-bloat core</dd>
          <dt>safety</dt><dd>btrfs snapshots · boot guard · xcy rollback</dd>
          <dt>runtime</dt><dd>runit · elogind · turnstile</dd>
          <dt>premier</dt><dd>syndr + yarro · xcy-login <b>[default]</b></dd>
          <dt>mainstream</dt><dd>niri · hyprland · mango · their shells</dd>
          <dt>live</dt><dd>labwc on both images</dd>
          <dt>kernel</dt><dd>xcyos-kernel 7.3.8 · zen 4/5 · cachyos + omarchy</dd>
          <dt>pipeline</dt><dd><span className="bar" aria-hidden="true"><i id="tel-bar" style={{ "--p": `${PIPELINE.pct}%` } as CSSProperties} /></span> <span id="tel-pipe">{PIPELINE.done} of {PIPELINE.all} roadmap steps done · {PIPELINE.pct}%</span></dd>
        </dl>
      </div>
    </section>
  );
}
