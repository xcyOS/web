import { Finder } from "@/components/finder";
import { Card, Html, Page, Sub, rich, table } from "@/components/kit";
import { defaultsList } from "@/components/lists";
import { Tuning as Cards } from "@/components/sections/tuning";
import { facts } from "@/lib/facts";
import { blob, tree } from "@/lib/tree";
import { metaOf } from "@/lib/meta";

export const metadata = metaOf("/tuning");
const groups = [...new Set(facts.sysctl.map((s) => s.g))];
const shown = (v: string) => (+v >= 1 << 26 && +v % (1 << 20) === 0 ? `${v} <small>(${+v / (1 << 20)} MiB)</small>` : v);

/** where a write goes on its way to the disk, and which setting decides at each stop */
function Memory() {
  const box = (x: number, w: number, cls: string, a: string, b: string, c: string) => <g><rect className={cls} x={x} y="40" width={w} height="86" /><text className="hi" x={x + 12} y="64">{a}</text><text x={x + 12} y="84">{b}</text><text x={x + 12} y="104" className="mi">{c}</text></g>;
  return (
    <svg className="dia" viewBox="0 0 820 170" role="img" aria-label="Cold pages go from RAM into zram, compressed with zstd, up to half of RAM. Written pages wait in the page cache and start going to the disk at 64 MiB, with a ceiling of 256 MiB. The I/O scheduler is ADIOS on flash and BFQ on spinning disks.">
      <path className="lm" d="M190 83H226M600 83H636" /><path className="ln" d="M396 83H432" />
      {box(10, 180, "bx", "RAM", "MGLRU picks what is cold", "swappiness 100")}
      {box(226, 170, "bm", "zram", "zstd, half of RAM", "page-cluster 0")}
      {box(432, 168, "bx", "page cache", "writeback from 64 MiB", "ceiling 256 MiB")}
      {box(636, 174, "ba", "the disk", "ADIOS on flash", "BFQ on platters")}
      <text x="10" y="156">Swapping into compressed RAM costs no disk access, so cold pages leave early and the page cache keeps the room.</text>
    </svg>
  );
}

export default function Tuning() {
  return (
    <Page path="/tuning" facts={[["sysctl keys", facts.sysctl.length], ["default files", facts.defaults.length], ["zram", <>50% <small>of RAM</small></>], ["TCP", "bbr + cake"], ["doctor fixes", "a few, by name"], ["mitigations off", "never"]]}
      jump={[["sysctl", "sysctl"], ["memory", "memory"], ["cpu", "CPU and storage"], ["files", "every file"], ["doctor", "the doctor"]]}>
      <Sub id="sysctl" note={<a className="ul" href={blob("system/srcpkgs/oxcy-defaults/files/sysctl-99-xcyos.conf")}>sysctl-99-xcyos.conf</a>}>Each key, with its reason</Sub>
      <div className="tune">
        {groups.map((g) => { const rows = facts.sysctl.filter((s) => s.g === g); return <Card key={g} wide={rows.length > 4} sig={g.replace(/\s*\(.*/, "").toUpperCase()} k={`${rows.length} keys`}><Html html={table(["key", "value", "why"], rows.map((s) => [s.k, `<span class="n">${shown(s.v)}</span>`, rich(s.w || (s.k.endsWith("control") ? "keeps queues short on lossy and long links" : s.k.endsWith("fastopen") ? "saves a round trip, both as client and server" : "room for bursts on fast links"))]))} /></Card>; })}
      </div>

      <Sub id="memory">Memory first goes to zram</Sub>
      <Card><Memory /></Card>

      <Sub id="cpu">CPU, storage and the checks</Sub>
      <Cards />

      <Sub id="files" note={<a className="ul" href={tree("system/srcpkgs/oxcy-defaults/files")}>oxcy-defaults/files</a>}>Every file the defaults package puts down</Sub>
      <Card>
        <Finder label="filter files, e.g. bluetooth or limits" unit="files" count={facts.defaults.length} />
        <Html html={defaultsList()} />
        <p className="hint">each says in its first lines why it exists · a file of the same name in /etc wins</p>
      </Card>

      <Sub id="doctor">The doctor reads it back</Sub>
      <div className="tune">
        <Card sig="OXCY DOCTOR // READS" k="changes nothing">
          <p className="desc">After a boot it compares the running machine with what this page says: the kernel and its config, the command line, the CPU driver, the scheduler of each disk, zram, BBR and the queue, the boot volume, drivers, and whether an update was interrupted.</p>
          <Html className="pre" html={`<b>$</b> oxcy doctor\n<b>$</b> oxcy doctor --check zram\n<b>$</b> oxcy doctor --json\n<b>$</b> oxcy doctor --trend   <i># pass and fail per kernel</i>`} />
        </Card>
        <Card sig="OXCY DOCTOR --FIX" k="a short list, held by a test">
          <ul className="fl"><li>turn the zram service on</li><li>set BBR and CAKE</li><li>make a read-only <code>/boot</code> writable again, with a file system check when it must</li><li>rebuild an initramfs older than its kernel or modules</li><li>refresh the boot loader&apos;s copies and its menu</li><li>move recovered fragments out of the boot volume</li></ul>
          <p className="hint">it never frees space by itself; everything else stays a finding with a hint</p>
        </Card>
      </div>
    </Page>
  );
}
