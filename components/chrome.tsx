import Link from "next/link";
import { AsciiArt } from "./ascii-art";
import { LiveStamp } from "./live";
import { ThemePicker } from "./theme-picker";
import { TopNav } from "./top-nav";
import { PIPELINE } from "@/lib/data/roadmap";
import { built, facts, kilo, num } from "@/lib/facts";
import { CHANNEL, COMMITS, ISSUES, LEDGER, OPEN, PUBLISHED, RELEASES, REPO } from "@/lib/links";
import { tree } from "@/lib/tree";
import { BRAND } from "@/lib/brand.mjs";
import { halves } from "@/lib/names.mjs";
import { GROUPS, PAGES } from "@/lib/pages";

/** the wordmark: the name bright, the capitals it ends with muted */
function Wordmark() {
  const [own, rest] = halves(BRAND.system);
  return <>{own}{rest ? <span className="bx">{rest}</span> : null}</>;
}

const stats = {
  get: [num(built.testing.packages.length), PUBLISHED ? "signed packages" : "packages built"],
  code: [kilo(facts.tree.rust), "lines of Rust"],
  desktop: ["1", "canvas, no workspaces"],
  system: [facts.lock.find((l) => l.k === "KERNEL_VERSION")!.v, "kernel, two builds"],
  project: [`${PIPELINE.done}/${PIPELINE.all}`, "steps done"],
} as const;

export function TopBar() {
  return (
    <header className="topbar">
      <Link className="brand" href="/" aria-label="xcyOS, the front page"><Wordmark /></Link>
      <TopNav stats={stats} />
      <div className="lks">
        <ThemePicker />
        <Link className="go" href="/download">download</Link>
      </div>
    </header>
  );
}

/** what the system is and whose names it uses; the legal page opens with it too */
export const INDEPENDENT = "xcyOS is an independent Linux® distribution based on Void Linux. It is not affiliated with, sponsored by or endorsed by the Void Linux project. Linux® is the registered trademark of Linus Torvalds in the U.S. and other countries.";

export function Footer() {
  return (
    <footer className="foot">
      <AsciiArt art="sign" className="sign" label={`${BRAND.system}, standing over its reflection. Below it a prompt types commands of the ${BRAND.tool} tool.`} />
      <div className="foot-in">
        {GROUPS.map(([group, label]) => (
          <div className="fcol" key={group}><div className="k">{label}</div>{PAGES.filter((p) => p.group === group).map((p) => <Link key={p.path} href={p.path}>{p.name}</Link>)}</div>
        ))}
        {OPEN ? <div className="fcol"><div className="k">github</div><a href={REPO}>source</a><a href={COMMITS}>commits</a><a href={tree("docs")}>docs</a></div> : null}
        <div className="fcol"><div className="k">packages</div><a href={RELEASES}>releases</a>{PUBLISHED ? <><a href={CHANNEL("testing")}>testing</a><a href={LEDGER}>ledger</a></> : null}<a href={ISSUES}>issues</a></div>
        <div className="fcol"><div className="k">elsewhere</div><a href="https://github.com/xcyOS">xcyOS</a><a href="https://x.com/_xcycx">x.com/_xcycx</a><a href="https://youtube.com/@xCy_cx">youtube</a></div>
      </div>
      <div className="foot-s"><LiveStamp sha={facts.sha} /></div>
      <div className="foot-l"><p>{INDEPENDENT}</p><nav aria-label="legal"><Link href="/legal">Legal</Link><Link href="/legal#licences">Licences</Link><Link href="/legal#source">Source code</Link></nav></div>
      <div className="foot-b"><span>© 2026 xCy and the xcyOS contributors</span><span>{BRAND.domain}</span><a href="#top">↑ top</a></div>
    </footer>
  );
}
