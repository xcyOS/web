import { Commits } from "@/components/commits";
import { Card, Cmd, Html, Page, Split, Sub, esc, link, table, treemap } from "@/components/kit";
import { FromTheTree } from "@/components/licences";
import { Channels } from "@/components/packages";
import { Source } from "@/components/sections/source";
import { built, facts, kilo, num, later } from "@/lib/facts";
import { ADDRESS, COMMITS, OPEN, RELEASES } from "@/lib/links";
import { blob, tree } from "@/lib/tree";
import { metaOf } from "@/lib/meta";

export const metadata = metaOf("/git");
const t = facts.tree;

export default function Git() {
  return (
    <Page path="/git" facts={[["files", num(t.files)], ["lines", kilo(t.lines)], ["of them Rust", kilo(t.rust)], ["crates", facts.crates.length], ["tests", num(facts.testsAll)], ["decisions", facts.adrCount]]}
      jump={[["code", "code"], ["commits", "commits"], ["shape", "shape"], ["releases", "releases"], ["clone", "work on it"]]}>
      {OPEN ? <Card className="flat"><Cmd label="take all of it">{`git clone https://${ADDRESS}`}</Cmd></Card> : null}
      <Sub id="code" note={OPEN ? `every file, as of ${facts.sha.slice(0, 7)}` : `a part of it, as of ${facts.sha.slice(0, 7)}`}>Read the code</Sub>
      <Source />
      <Sub id="commits" note={OPEN ? <a className="ul" href={COMMITS}>all on GitHub</a> : `the newest ${facts.commits.length} of ${facts.history}`}>Commits, newest first</Sub>
      <Card><Commits initial={facts.commits} /><FromTheTree /></Card>
      <Sub id="shape">What the tree is made of</Sub>
      <Card sig="BY AREA // LINES" k="the size of a box is its lines"><Html html={treemap(t.dirs, 1100, 360, (p) => tree(p))} /></Card>
      <div className="tune">
        <Card sig="LANGUAGES" k="lines"><Split parts={[["Rust", t.rust, "c-a"], ["everything else", t.lines - t.rust, "c-c"]]} /><p className="hint">everything else is documents, package templates, shaders, kernel configuration and shell scripts</p></Card>
        <Card sig="THE LARGEST FILES" k="lines"><Html html={table(["file", "lines"], t.largest.slice(0, 8).map((f) => [`${link(blob(f.path), f.path.split("/").slice(-1)[0], "")} <span class="no">${esc(f.path.split("/").slice(0, -1).join("/"))}</span>`, `<span class="n">${num(f.n)}</span>`]))} /></Card>
      </div>
      <Sub id="releases" note={RELEASES ? <a className="ul" href={RELEASES}>on GitHub</a> : undefined}>Releases</Sub>
      <Card><Channels initial={built.testing} later={later} /></Card>
      <Sub id="clone">Work on it</Sub>
      <div className="tune">
        {OPEN ? <Card wide sig="FIRST BUILD" k="Rust and nothing else"><Cmd label="build the tool">cd oxcy/tools && cargo build -p oxcy</Cmd><Cmd label="where things stand">./target/debug/oxcy agent brief</Cmd><Cmd label="every gate">./target/debug/oxcy selftest</Cmd></Card> : null}
        <Card wide sig="THE HOUSE RULES"><p className="desc">Every bug that is fixed leaves a test. Every decision is written down. No hosted CI: the gates run on your machine, the same ones that run before a publish.</p><div className="eco-links"><a className="btn" href={blob("CONTRIBUTING.md")}>contributing</a><a className="btn" href={blob("AGENTS.md")}>for agents</a><a className="btn" href={blob("SECURITY.md")}>security</a></div></Card>
      </div>
    </Page>
  );
}
