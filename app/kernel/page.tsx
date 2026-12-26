import { AsciiArt } from "@/components/ascii-art";
import { Finder } from "@/components/finder";
import { Card, Flow, Html, Page, Split, Sub, esc, table } from "@/components/kit";
import { chipsOf, patchList, policyList } from "@/components/lists";
import { KernelCards, KERNEL_GATE, KERNEL_OFF } from "@/components/sections/kernel";
import { built, facts, mb } from "@/lib/facts";
import { File } from "@/components/file";
import { PUBLISHED, UP } from "@/lib/links";
import { blob, tree } from "@/lib/tree";
import { metaOf } from "@/lib/meta";

export const metadata = metaOf("/kernel");
const K = "system/srcpkgs/linux-xcyos";
const lock = Object.fromEntries(facts.lock.map((l) => [l.k, l.v]));
const pkg = (n: string) => built.testing.packages.find((p) => p.name === n)!;
const file = (n: string) => pkg(n).file;
const take = facts.patches.filter((p) => p.v === "take").length, defer = facts.patches.filter((p) => p.v === "defer").length, skip = facts.patches.filter((p) => p.v === "skip").length;
const symbols = facts.policy.flatMap((g) => g.items);

export default function Kernel() {
  return (
    <Page path="/kernel" facts={[["Linux", lock.KERNEL_VERSION], ["builds", 2], ["policy symbols", symbols.length], ["patches read", facts.patches.length], ["asserted at build", KERNEL_GATE.length], ["package", mb(pkg("linux-xcyos").size)]]}
      jump={[["layers", "layers"], ["flavors", "flavors"], ["policy", "policy"], ["patches", "patches"], ["lock", "the lock"], ["releases", "a new release"]]}>
      <div className="tune" style={{ marginTop: 28 }}>
        <Card sig={`LINUX-XCYOS ${pkg("linux-xcyos").ver}`} k={`from ${lock.BASE_TAG}`} wide className="asc-card">
          <div className="asc-row">
            <AsciiArt art="kernel" label="The kernel package drawn as a chip: seven build layers from Linux stable up to Clang ThinLTO, sixteen cores, and the scheduler, tick, memory and I/O settings." />
            <div>
              <p className="desc">Linux stable, built for Void with Void&apos;s own <code>xbps-src</code>, so DKMS, dracut and <code>vkpurge</code> work as with any Void kernel. Nobody edits a version by hand: <code>oxcy sync kernel</code> resolves the release, applies every patch to the exact tarball that will be built, and only then writes the lock the build reads.</p>
              <dl className="tel">
                <dt>scheduler</dt><dd>BORE by default · sched_ext ready</dd>
                <dt>tick</dt><dd>1000 Hz · stops on idle CPUs</dd>
                <dt>preemption</dt><dd>full (CONFIG_PREEMPT)</dd>
                <dt>compiler</dt><dd>Clang · ThinLTO · <span className="nb">-O3</span> · lld</dd>
                <dt>{PUBLISHED ? "download" : "size"}</dt><dd><File name={file("linux-xcyos")}>portable</File> {mb(pkg("linux-xcyos").size)} · <File name={file("linux-xcyos-zen")}>zen</File> {mb(pkg("linux-xcyos-zen").size)} · {PUBLISHED ? <>headers <File name={file("linux-xcyos-headers")}>portable</File>, <File name={file("linux-xcyos-zen-headers")}>zen</File></> : "the packages wait for the first publish"}</dd>
              </dl>
            </div>
          </div>
          <p className="hint">drawing · the layers and settings are the real ones, the core load is not a measurement</p>
        </Card>
      </div>
      <KernelCards />

      <Sub id="policy" note={<a className="ul" href={blob(`${K}/files/xcyos-tweaks.cfg`)}>xcyos-tweaks.cfg</a>}>The policy, line by line</Sub>
      <Card>
        <Finder label="filter symbols, e.g. zram or hardened" unit="symbols" count={symbols.length} chips={[["y", "built in", symbols.filter((s) => s.v === "y").length], ["m", "module", symbols.filter((s) => s.v === "m").length], ["n", "off", symbols.filter((s) => s.v === "n").length], ["v", "a value", symbols.filter((s) => !["y", "m", "n"].includes(s.v)).length]]} />
        <Html html={policyList()} />
      </Card>
      <div className="tune" style={{ marginTop: 14 }}>
        <Card sig="ASSERTED // AFTER OLDDEFCONFIG" k={`${KERNEL_GATE.length} symbols`}>
          <p className="desc">The template refuses to finish when one of these is missing, so a patch that drifts can never ship quietly.</p>
          <div className="cfg">{KERNEL_GATE.map((s) => <span key={s}>{s}</span>)}</div>
        </Card>
        <Card sig="REFUSED // DEBUG CHECKS" k={`${KERNEL_OFF.length} symbols`}>
          <p className="desc">Each of these costs every machine a little all the time. The build fails if one comes back.</p>
          <div className="cfg dim">{KERNEL_OFF.map((s) => <span key={s}>{s}</span>)}</div>
          <p className="hint">the portable build also fails if X86_NATIVE_CPU leaks in</p>
        </Card>
      </div>

      <Sub id="patches" note={<a className="ul" href={blob(`${K}/files/patchsets.list`)}>patchsets.list</a>}>Every patch, with its verdict</Sub>
      <Card>
        <p className="desc" style={{ marginBottom: 14 }}>The patches of <a className="ul" href={UP.omarchyPkgs}>another distribution&apos;s kernel</a>, pinned to one commit and read one by one. Taken: plain to judge and clearly right. Deferred: data path, scheduler or memory without an upstream review.</p>
        <Split parts={[["taken", take, "c-a"], ["deferred", defer, "c-c"], ["skipped", skip, "c-f"]]} />
        <div style={{ height: 18 }} />
        <Finder label="filter patches, e.g. amdgpu or bluetooth" unit="patches" count={facts.patches.length} chips={chipsOf(facts.patches, (p) => p.v, { take: "taken", defer: "deferred", skip: "skipped" }, ["take", "defer", "skip"])} />
        <Html className="lazy" html={patchList()} />
      </Card>

      <Sub id="lock" note={<a className="ul" href={blob(`${K}/files/upstream.env`)}>upstream.env</a>}>The lock</Sub>
      <Card>
        <p className="desc" style={{ marginBottom: 12 }}>Everything the build may read, committed. <code>oxcy sync kernel --locked</code> rebuilds exactly these bytes and refuses any others.</p>
        <Html html={table(["key", "value"], facts.lock.map((l) => [esc(l.k), l.v.startsWith("https://") ? `<a class="ul" href="${esc(l.v)}">${esc(l.v.replace("https://", ""))}</a>` : l.k === "EXTRA_PATCHES" ? l.v.split(" ").map(esc).join("<br>") : esc(l.v)]))} />
      </Card>

      <Sub id="releases">From upstream to your machine</Sub>
      <Card>
        <Flow label="how a new kernel release is made" steps={[["check", "Is there a newer stable kernel?", "oxcy sync kernel --check"], ["sync", "Resolve, fetch, apply every patch to the real tarball, write the lock.", "oxcy sync kernel"], ["build", "Both kernels from one template. About 28 minutes cold, 10 to 13 from the compiler cache.", "oxcy repo build"], ["test", "Boot, DKMS and a kernel rollback in the lab.", "oxcy lab kernel-rollback"], ["publish", "Signed onto testing, later promoted unchanged.", "oxcy repo publish --channel testing"]]} />
        <div className="eco-links"><a className="btn" href={tree(K)}>the template</a><a className="btn" href={tree(`${K}/files/patches`)}>staged patches</a><a className="btn" href={blob("docs/xcyos/KERNEL.md")}>KERNEL.md</a></div>
      </Card>
    </Page>
  );
}
