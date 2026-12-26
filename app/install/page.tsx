import { Card, Flow, Html, Page, Sub, rich, table } from "@/components/kit";
import { docTable } from "@/components/lists";
import { Install as Sim } from "@/components/sections/sims";
import { facts, num } from "@/lib/facts";
import { blob, tree } from "@/lib/tree";
import { metaOf } from "@/lib/meta";

export const metadata = metaOf("/install");
const yes = (b: boolean) => (b ? `<span class="ok">✓</span>` : `<span class="no">–</span>`);
/** screens whose own text is drawn by their module, said in a line here */
const SAY: Record<string, string> = {
  network: "Wired works by itself; Wi-Fi is picked and joined here. From the full image an install needs neither.",
  hardware: "What was found: CPU, GPU, memory, firmware, a hypervisor. The kernel and the drivers follow from it.",
  partitions: "The plan before it is written: which partitions are kept, shrunk, created or lost.",
  "root-account": "Locked by default, or with a password of its own.",
};
const parts = facts.lab.filter((t) => /^(The loop|Machine profiles)/.test(t.h));

/** three ways onto a disk, as bars of the same disk */
function Disks() {
  const row = (y: number, name: string, segs: readonly (readonly [number, string, string])[]) => {
    let x = 130;
    return <g><text x="0" y={y + 22} className="hi">{name}</text>{segs.map(([w, cls, label]) => { const at = x; x += w; return <g key={label + at}><rect className={cls} x={at} y={y} width={w - 3} height="36" /><text x={at + 8} y={y + 22} className={cls === "bm" ? "hi" : ""}>{w > 60 ? label : ""}</text></g>; })}</g>;
  };
  return (
    <svg className="dia" viewBox="0 0 820 176" role="img" aria-label="Whole disk: a boot and a root partition. Beside another system: its partitions stay, ours go into the free space. By shrinking: one partition gives room, its files stay.">
      {row(8, "whole disk", [[70, "bm", "boot"], [620, "bm", "xcyOS · btrfs, ext4 or xfs"]])}
      {row(62, "beside", [[50, "bx", "efi"], [310, "bx", "the other system, untouched"], [70, "bm", "boot"], [260, "bm", "xcyOS"]])}
      {row(116, "shrink", [[50, "bx", "efi"], [250, "ba", "gives room, keeps its files"], [70, "bm", "boot"], [260, "bm", "xcyOS"], [60, "bx", ""]])}
      <text x="130" y="172">green is written, grey is kept, amber is made smaller</text>
    </svg>
  );
}

export default function Install() {
  return (
    <Page path="/install" facts={[["screens", facts.steps.length], ["network needed", "full image: no"], ["disk strategies", 3], ["file systems", 3], ["layouts in the lab", facts.matrix.length], ["installer, lines", num(facts.crates.find((c) => c.name === "oxcy-install")!.n)]]}
      jump={[["sim", "watch it"], ["how", "how it runs"], ["screens", "every screen"], ["disk", "the disk"], ["lab", "in the lab"]]}>
      <Card className="flat"><p className="desc"><b>There is no image to download yet.</b> A release has two: the full one installs without a network and boots into a live desktop; the online one is a text console and the installer, and downloads the system while it installs. The lab builds both and installs from them on BIOS and UEFI; their first release is the next step on the <a className="ul" href="/roadmap">roadmap</a>. What follows is how they install.</p></Card>
      <Sub id="sim">Watch an install</Sub>
      <Sim />

      <Sub id="how">Ask first, write last</Sub>
      <Card>
        <Flow label="an install from start to end" steps={[["ask", "All the questions, any of them again.", "nothing written"], ["check", "Every file of the medium is hashed on all cores.", "SHA256SUMS"], ["agree", "The disk plan as a list. Type YES.", "last safe point"], ["disk", "Partitions, LUKS2, file systems, subvolumes.", "≥ 16 GiB"], ["packages", "From the signed repository on the full image, or downloaded by the online one.", "xbps"], ["boot", "Kernels, the menu, a first snapshot.", "v0"]]} />
        <p className="hint">a failed install says what to check first for the stage it stopped in, keeps its log, and can simply be started again</p>
      </Card>

      <Sub id="screens" note={<a className="ul" href={tree("tools/crates/oxcy-install")}>oxcy-install</a>}>Every screen</Sub>
      <Card><Html html={table(["screen", "what it asks", "kind"], facts.steps.map((s, i) => [`<span class="no">${String(i + 1).padStart(2, "0")}</span>  ${s.t}`, rich(s.w || SAY[s.k] || ""), s.kind.toLowerCase()]))} /></Card>

      <Sub id="disk">The disk, planned before it is touched</Sub>
      <Card>
        <Disks />
        <p className="desc" style={{ marginTop: 14 }}>The plan is data: it is computed from what is on the disk, checked (aligned, inside the disk, touching nothing it should not), printed, and only then carried out. Next to Windows, an install stops when Windows is hibernated or was not shut down cleanly. LUKS2 goes with Limine; the combination with GRUB is refused, because it would not boot.</p>
      </Card>
      <div className="tune" style={{ marginTop: 14 }}>
        <Card sig="BTRFS // THE DEFAULT" k="snapshots, rollback"><Html className="pre" html={"<b>@</b>            /\n<b>@home</b>        /home       <i>your files, never rolled back</i>\n<b>@snapshots</b>   /.snapshots\n<b>@log</b>         /var/log    <i>logs survive a rollback</i>\n<b>@cache</b>       /var/cache"} /></Card>
        <Card sig="WITHOUT QUESTIONS" k="the same installer"><Html className="pre" html={"<b>$</b> sudo oxcy install --guided    <i># the screens</i>\n<b>$</b> sudo oxcy install --from-env  <i># answers from variables</i>\n<b>$</b> sudo oxcy install --kernel auto\n            <i># or zen, generic</i>"} /><p className="hint">both end in the same code, so what the lab drives is what you use</p></Card>
      </div>

      <Sub id="lab" note={<a className="ul" href={blob("docs/xcyos/LAB.md")}>LAB.md</a>}>Installed over and over</Sub>
      <Card sig="LAYOUTS" k="each one installed, booted and asked what it is">
        <Html html={table(["layout", "file system", "boot loader", "UEFI", "encrypted"], facts.matrix.map((m) => [m.n.replace(/^xcywm-/, ""), m.fs, m.boot, yes(m.efi), yes(m.luks)]))} />
      </Card>
      {parts.map((t) => <Card key={t.h + t.head.length + t.rows.length} sig={t.h.startsWith("Machine") ? "THE MACHINES IT RUNS ON" : t.head[1] === "Machine" ? "THE SCENARIOS" : "THE LOOP"} k={`${t.rows.length} rows`}><Html html={docTable(t)} /></Card>)}
    </Page>
  );
}
