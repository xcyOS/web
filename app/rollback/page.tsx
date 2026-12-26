import { Card, Flow, Fork, Html, Page, Sub, table } from "@/components/kit";
import { docTable } from "@/components/lists";
import { Rollback as Sim } from "@/components/sections/sims";
import { facts } from "@/lib/facts";
import { blob, tree } from "@/lib/tree";
import { metaOf } from "@/lib/meta";

export const metadata = metaOf("/rollback");
const faults = facts.lab.filter((t) => /^fault/i.test(t.h));

export default function Rollback() {
  return (
    <Page path="/rollback" facts={[["snapshots per update", 2], ["ways back", 3], ["phases, each resumable", 5], ["unconfirmed boots allowed", 1], ["room kept free", "checked"], ["network needed", "none"]]}
      jump={[["sim", "try it"], ["update", "an update"], ["lanes", "three ways back"], ["yourself", "by hand"], ["faults", "tested by breaking it"]]}>
      <Sub id="sim">Pick a snapshot</Sub>
      <Sim />

      <Sub id="update">What one update does</Sub>
      <div className="tune">
        <Card wide>
          <Flow label="the phases of an update" steps={[["check", "Free space, half-configured packages, a boot that would not survive it.", "refuses early"], ["before", "A snapper snapshot, and a copy of every xcyOS package about to be replaced.", "#pre"], ["transaction", "xbps, detached from your terminal, with sleep and shutdown held off.", "phase=transaction"], ["converge", "New defaults arrive, what you removed stays removed, menus and modules are rebuilt.", "phase=converge"], ["after", "A second snapshot. The boot guard is armed for the next start.", "#post"]]} />
        </Card>
        <Card sig="CUT OFF HALFWAY" k="closing the terminal changes nothing">
          <p className="desc">The run writes its phase to <code>/var/lib/xcyos/update-state</code> as it goes. After a power cut, <code>oxcy doctor</code> names the phase it stopped in and the next command finishes the job.</p>
          <Html className="pre" html={`<b>$</b> oxcy doctor --check update\n<u>  interrupted in phase transaction</u>\n<b>$</b> sudo oxcy update --resume\n<i>  configure · converge · hooks</i>\n<b>  phase=done</b>`} />
        </Card>
        <Card sig="THE FEW COMMANDS" k="sudo where it changes something">
          <dl className="tel cl">
            <dt>sudo oxcy update</dt><dd>the only updater; the shell has none of its own</dd>
            <dt>oxcy update --check</dt><dd>what is waiting; exits 2 when something is</dd>
            <dt>sudo oxcy rollback 12</dt><dd>snapshot 12 becomes the system, the current one is kept aside</dd>
            <dt>sudo oxcy rollback --to previous</dt><dd>the packages move to the frozen release before this one</dd>
          </dl>
        </Card>
      </div>

      <Sub id="lanes" note="tried in this order, on the second boot that never reached the desktop">Three ways back</Sub>
      <Card sig="ONE UPDATE, TWO ENDINGS" k="nobody has to be there">
        <Fork label="what follows an update, when it works and when it does not" shared={["snapshot", "update", "restart"]} lanes={[
          ["it works", ["the desktop comes up", "the boot is confirmed", "the count is zero again"], "ok"],
          ["it does not", ["the first boot is not confirmed", "nor is the second", "the state from before the update starts", "the desktop is back"], "bad"],
        ]} />
      </Card>
      <Card>
        <Html html={table(["lane", "when", "what happens", "what it needs"], [
          ["1 · the snapshot", "btrfs with snapper", "the newest snapshot from before the update is made the default entry and boots read-only, with nobody at the keyboard; <code>oxcy rollback</code> then makes it the system", "nothing: it is already on the disk"],
          ["2 · previous packages", "no snapshot, e.g. ext4 or xfs", "the replaced xcyOS packages are put back from the copy the update kept, and held until a newer version is out", "no network"],
          ["3 · the rescue kernel", "no copy either, and a kernel changed", "Void's own gcc-built kernel starts instead, without the splash", "a kernel nobody tuned"],
        ])} />
        <div className="eco-links"><a className="btn" href={tree("tools/crates/oxcy-boot/src")}>oxcy-boot/src</a><a className="btn" href="/boot#guard">how a boot is confirmed</a></div>
      </Card>

      <Sub id="yourself">Going back by hand</Sub>
      <div className="tune">
        <Card sig="FROM THE MENU" k="nothing starts at all"><p className="desc">Limine lists the snapshots. Boot one, look around, then make it permanent with <code>sudo oxcy rollback</code>. <code>@home</code> is its own subvolume, so your files stay as they are.</p></Card>
        <Card sig="FROM A RELEASE" k="frozen, hashed, signed"><p className="desc"><code>oxcy rollback --to TAG</code> reads the ledger, checks the frozen index against the hash written there, pins that repository and moves every changed package in one transaction. The kernel stays.</p></Card>
      </div>

      <Sub id="faults" note={<a className="ul" href={blob("docs/xcyos/LAB.md")}>LAB.md</a>}>Tested by breaking it</Sub>
      {faults.map((t) => (
        <Card key={t.h} sig={t.h.startsWith("Fault cases") ? "WRITTEN, NOT RUN YET" : "RUN IN EVERY FULL ROUND"} k="on throwaway virtual machines"><Html html={docTable(t)} /></Card>
      ))}
    </Page>
  );
}
