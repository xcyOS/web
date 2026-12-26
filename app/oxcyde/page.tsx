import { Bars, Card, Html, Page, Sub, crateGraph } from "@/components/kit";
import { crateList, docTable } from "@/components/lists";
import { OxcydeDesk } from "@/components/sections/oxcyde-desk";
import { facts, kilo, num, wmCrates } from "@/lib/facts";
import { PROGRAMS, PROGRAMS_TOTAL } from "@/lib/data/compare";
import { blob } from "@/lib/tree";
import { metaOf } from "@/lib/meta";

export const metadata = metaOf("/oxcyde");
const shell = (h: string) => facts.shell.find((t) => t.h === h)!;
const lines = wmCrates.reduce((a, c) => a + c.n, 0);

export default function Null() {
  return (
    <Page path="/oxcyde" facts={[["crates", wmCrates.length], ["lines of Rust", kilo(lines)], ["tests", num(facts.testsAll - facts.tests)], ["shell process", "1"], ["on disk, all of it", "68 MB"], ["toolkits", "0"]]}
      jump={[["parts", "the parts"], ["weight", "weight"], ["keys", "keys"], ["crates", "crates"], ["memory", "memory"]]}>
      <Sub id="parts">The parts</Sub>
      <OxcydeDesk />

      <Sub id="weight" note={<a className="ul" href={blob("docs/xcyos/NUMBERS.md")}>NUMBERS.md</a>}>What it weighs</Sub>
      <Card sig="PROGRAM FILES // MB" k={`${PROGRAMS_TOTAL} with the system tool`}>
        <Bars rows={PROGRAMS.map(([n, w, v]) => [n, w, v, `${v.toFixed(1)} MB`])} />
        <p className="hint">read from the signed packages of 2026-12-22 · the shared libraries they load come from Void and are not counted</p>
      </Card>

      <Sub id="keys" note="every one can be changed in the shell's settings">The shell&apos;s keys</Sub>
      <Card><Html html={docTable(shell("Keys"), true)} /></Card>

      <Sub id="crates" note="who uses whom, users above what they use">Crates</Sub>
      <Card>
        <Html className="scr" html={crateGraph(wmCrates, "xcywm-")} />
        <Html html={crateList("xcywm/")} />
      </Card>

      <Sub id="memory" note="one laptop, 1920×1080, 2026-11-20">Held to a budget</Sub>
      <Card>
        <p className="desc" style={{ marginBottom: 12 }}>Idle means nothing open and the screen unlocked, memory as PSS. These were measured on one machine before the shell moved onto xcywm; the script that reads them fails the check when a limit is passed, and new readings on real hardware are still to come.</p>
        <Html html={docTable(shell("Resource usage"))} />
      </Card>
    </Page>
  );
}
