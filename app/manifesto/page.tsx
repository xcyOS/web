import { Card, Html, Page, Sub, esc, rich, table } from "@/components/kit";
import { docTable } from "@/components/lists";
import { Manifesto as Promises } from "@/components/sections/manifesto";
import { facts, num } from "@/lib/facts";
import { blob } from "@/lib/tree";
import { metaOf } from "@/lib/meta";

export const metadata = metaOf("/manifesto");
const RULES: readonly (readonly [string, string, string])[] = [
  ["One owner per concern", "Two programs that both set the wallpaper will fight. OWNERS.toml names one path for each concern, and everyone else asks it.", "owners gate"],
  ["Delivery first", "Nothing ships that an update from the signed repository cannot deliver to a machine that is already installed.", "no-dangling gate"],
  ["Event-driven only", "No sleep-and-look-again loops in session code. A resting desktop does nothing.", "review, and the wakeup budget"],
  ["Budgets are measured on a real GPU", "Submissions per frame, idle redraws, wakeups, memory. Until a number was read on real hardware, it is not claimed.", "still open"],
  ["No hosted CI", "The gates run where the work is done: locally and in the lab.", "oxcy selftest"],
  ["What is installed stays std-only", "The tool on your machine links no third-party crate. Only developer commands may, and only three.", "std-only gate"],
  ["Every bug leaves a gate", "A fix comes with the test or the rule that would have caught it.", "tests, spectra rules"],
  ["On Void, not of Void", "Built on Void Linux and not affiliated with it. The structure learned from Ryoku, and says so.", "NOTICE"],
];

export default function Manifesto() {
  return (
    <Page path="/manifesto" facts={[["promises", 6], ["rules", RULES.length], ["owned concerns", facts.owners.length], ["gates", facts.gates.length], ["repositories", 1], ["version", "0.1.0"]]}
      jump={[["promises", "promises"], ["rules", "rules"], ["owners", "owners"], ["numbers", "numbers"]]}>
      <Sub id="promises">Six promises</Sub>
      <Promises />
      <Sub id="rules" note={<a className="ul" href={blob("docs/structure.md")}>structure.md</a>}>The rules the tree is held to</Sub>
      <Card><Html html={table(["rule", "what it means", "held by"], RULES.map((r) => r.map(esc)))} /></Card>
      <Sub id="owners" note={<a className="ul" href={blob("OWNERS.toml")}>OWNERS.toml</a>}>Who owns what</Sub>
      <Card><Html html={table(["concern", "owner", "what that covers", "who asks it"], facts.owners.map((o) => [esc(o.c), `<span class="ok">${esc(o.o)}</span>`, rich(o.w), esc(o.r.join(", ") || "nobody else")]))} /></Card>
      <Sub id="numbers" note={<a className="ul" href={blob("docs/xcyos/NUMBERS.md")}>NUMBERS.md</a>}>Numbers with a date and a source</Sub>
      {facts.numbers.map((t) => <Card key={t.h} sig={t.h.toUpperCase()}><Html html={docTable(t)} /></Card>)}
      <Card><p className="desc">Counted again when this page was built: {num(facts.tree.files)} files, {num(facts.tree.lines)} lines of text, {num(facts.tree.rust)} of them Rust, {num(facts.testsAll)} tests. Boot time, idle CPU and GPU work on real hardware are not measured yet, so they are not here.</p></Card>
    </Page>
  );
}
