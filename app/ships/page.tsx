import { Finder } from "@/components/finder";
import { Bars, Card, Html, Page, Sub } from "@/components/kit";
import { imageList } from "@/components/lists";
import { facts } from "@/lib/facts";
import { blob, tree } from "@/lib/tree";
import { metaOf } from "@/lib/meta";

export const metadata = metaOf("/ships");
const all = facts.image.flatMap((g) => g.p), own = all.filter((p) => p.own).length;

export default function Ships() {
  return (
    <Page path="/ships" facts={[["on the list", all.length], ["from this tree", own], ["from Void, as they come", all.length - own], ["groups", facts.image.length], ["installed, with dependencies", 662], ["on btrfs, zstd", <>2.8 <small>GB</small></>]]}
      jump={[["list", "the list"], ["groups", "by group"], ["machine", "per machine"], ["never", "what you will not find"]]}>
      <Sub id="list" note={<a className="ul" href={blob("installation/mklive/packages.xcywm.txt")}>packages.xcywm.txt</a>}>Every package, and why it is there</Sub>
      <Card>
        <Finder label="filter packages, e.g. pipewire or font" unit="packages" count={all.length} chips={[["own", "this tree", own], ["void", "void", all.length - own]]} />
        <Html html={imageList()} />
      </Card>
      <Sub id="groups">By group</Sub>
      <Card><Bars rows={facts.image.toSorted((a, b) => b.p.length - a.p.length).map((g) => [g.g.replace(/\s*\(.*/, "").replace("Network + basics", "Network"), g.p.slice(0, 3).map((p) => p.n).join(", "), g.p.length, String(g.p.length)])} /></Card>
      <Sub id="machine">Your machine decides the rest</Sub>
      <div className="tune">
        <Card sig="ADDED WHEN IT FITS" k="read from PCI ids and CPU flags">
          <ul className="fl"><li>Mesa&apos;s Vulkan and video drivers for the AMD or Intel GPU that is there</li><li>NVIDIA&apos;s open modules for Turing and newer, the 580 series for Maxwell to Volta, nouveau before that</li><li>the Zen kernel on a CPU with every Zen 4 flag</li><li>guest agents under the matching hypervisor only</li><li>Bluetooth and power tools where the hardware exists</li></ul>
        </Card>
        <Card sig="CHOSEN BY YOU" k="software groups in the installer">
          <p className="desc">Development, drawing, video, chat, games, printing, backup, input methods: each a group you tick in the installer, and add or drop later with <code>oxcy pkg group</code>. What you remove is written down, so an update never brings it back.</p>
          <div className="eco-links"><a className="btn" href={tree("tools/crates/oxcy-distro/src")}>the package sets</a></div>
        </Card>
      </div>
      <Sub id="never">What you will not find</Sub>
      <Card><div className="cfg dim"><span>a second desktop</span><span>systemd</span><span>a shell updater of its own</span><span>drivers for hardware you do not have</span><span>telemetry</span><span>a rebuilt copy of Void&apos;s packages</span></div></Card>
    </Page>
  );
}
