import type { ReactNode } from "react";
import { ThemePicker } from "./theme-picker";

/** nav entries of the top bar; the highlight follows the section heads (see lib/effects.ts) */
const NAV = ["source", "boot", "desktop", "ecosystem", "rollback", "stack", "kernel", "install", "verify", "lineage", "roadmap", "faq"] as const;

export function TopBar() {
  return (
    <header className="topbar">
      <div className="mark">
        <a className="brand" href="#top">xcy<span className="bx">OS</span></a>
        <a className="node" href="https://xcy.cx">xcy.labs ↗</a>
      </div>
      <nav className="topnav" aria-label="sections">
        {NAV.map((id) => <a key={id} className="nv" href={`#${id}`}>{id}</a>)}
      </nav>
      <div className="role">void linux · runit · niri · krnl 7.3.8</div>
      <div className="lks">
        <ThemePicker />
      </div>
    </header>
  );
}

export function Footer() {
  return (
    <footer className="foot">
      <div className="foot-in">
        <div>
          <div className="brand">xcy<span className="bx">OS</span></div>
          <div className="k">atomic void · zero overhead · lab build · 2026</div>
        </div>
        <div className="fcol"><div className="k">SITE</div><a href="#boot">boot</a><a href="#desktop">desktop</a><a href="#rollback">rollback</a><a href="#roadmap">roadmap</a></div>
        <div className="fcol"><div className="k">XCY.CX</div><a href="https://xcy.cx">xcy.cx</a><a href="https://xcy.cx/projects">projects</a><a href="https://xcy.cx/devblog">devblog</a></div>
        <div className="fcol"><div className="k">CHANNELS</div><a href="https://github.com/xcycx">github.com/xcycx</a><a href="https://x.com/_xcycx">x.com/_xcycx</a><a href="https://youtube.com/@xCy_cx">youtube.com/@xCy_cx</a></div>
      </div>
      <div className="foot-b"><span>© 2026 xCy labs</span><span>os.xcy.cx · built on void</span><a href="#top">↑ top</a></div>
    </footer>
  );
}

/** The decorations every framed surface carries: two corner ticks, the flowing rail, and the two
    pointer lights (a lit edge and a grid sheen, each a small disc on its own layer). Rendered on the
    server; lib/effects.ts only moves them. Must be the first children of an element with class "fx". */
export function Fx() {
  return (
    <>
      <i className="c br" aria-hidden="true" />
      <i className="c tr" aria-hidden="true" />
      <i className="fx-rail" aria-hidden="true" />
      <i className="fx-edge" aria-hidden="true"><b /></i>
      <i className="fx-grid" aria-hidden="true"><b /></i>
    </>
  );
}

/** a numbered section head; the label decodes once as it scrolls in */
export function SectionHead({ id, n, children }: { id: string; n: ReactNode; children: string }) {
  return <h2 className="sech rv" id={id}><span>{n}</span><b className="sx">{` / ${children}`}</b></h2>;
}
