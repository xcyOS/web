import { Finder } from "@/components/finder";
import { Card, Html, Page, Split, Sub, crateGraph } from "@/components/kit";
import { adrList, chipsOf, commandList, crateList } from "@/components/lists";
import { OxcyTool } from "@/components/sections/oxcy-tool";
import { facts, kilo, num, toolCrates } from "@/lib/facts";
import { blob } from "@/lib/tree";
import { metaOf } from "@/lib/meta";

export const metadata = metaOf("/oxcy");
const kinds = chipsOf(facts.commands, (c) => c.k, {}, ["read", "local", "root", "outward", "system"]);
const tone: Record<string, string> = { read: "c-a", local: "c-c", root: "c-b", outward: "c-d", system: "c-e" };

export default function Oxcy() {
  return (
    <Page path="/oxcy" facts={[["commands", facts.commands.length], ["crates", toolCrates.length], ["lines of Rust", kilo(toolCrates.reduce((a, c) => a + c.n, 0))], ["tests", num(facts.tests)], ["third-party crates installed", 0], ["decisions", facts.adrCount]]}
      jump={[["tool", "the tool"], ["commands", "commands"], ["crates", "crates"], ["agents", "agents"], ["decisions", "decisions"]]}>
      <Sub id="tool">One program</Sub>
      <OxcyTool />

      <Sub id="commands" note={<a className="ul" href={blob("tools/crates/oxcy-common/src/commands.rs")}>commands.rs</a>}>Every command</Sub>
      <Card>
        <p className="desc" style={{ marginBottom: 14 }}>Each command says how far it can reach. <b className="k-read">read</b> changes nothing, <b className="k-local">local</b> writes a checkout, <b className="k-root">root</b> touches disks, <b className="k-outward">outward</b> leaves this machine, <b className="k-system">system</b> changes it.</p>
        <Split parts={kinds.map(([k, , n]) => [k, n, tone[k]] as const)} />
        <div style={{ height: 18 }} />
        <Finder label="filter commands, e.g. firewall or kernel" unit="commands" count={facts.commands.length} chips={kinds} />
        <Html html={commandList()} />
      </Card>

      <Sub id="crates" note="users above what they use">Crates</Sub>
      <Card>
        <Html className="scr" html={crateGraph(toolCrates, "oxcy-")} />
        <Html html={crateList("tools/")} />
      </Card>

      <Sub id="agents">Made to be operated by agents too</Sub>
      <div className="tune">
        <Card sig="ASK BEFORE YOU ACT" k="oxcy agent"><Html className="pre" html={"<b>$</b> oxcy agent brief       <i># where things stand</i>\n<b>$</b> oxcy agent may repo publish\n<u>  outward: needs a person's yes</u>   <i>exit 1</i>\n<b>$</b> oxcy agent explain mklive\n<i>  what it does, its log, its rerun, what to check</i>"} /></Card>
        <Card sig="FAILURES EXPLAIN THEMSELVES" k="oxcy incident"><p className="desc">A failed run leaves an incident: the steps that failed, what each said, the known failure it matches with its fix, and the command that runs that step again alone. A later pass of the same command closes it. The bundle for a bug report is redacted of names, addresses and serial numbers.</p></Card>
      </div>

      <Sub id="decisions" note={<a className="ul" href={blob("docs/DECISIONS.md")}>DECISIONS.md</a>}>Why it is the way it is</Sub>
      <Card>
        <Finder label="search the decisions, e.g. rollback or runit" unit="decisions" count={facts.adrs.length} />
        <Html className="lazy" html={adrList()} />
      </Card>
    </Page>
  );
}
