import Link from "next/link";
import { Bars, Card, Cmd, Page, Sub } from "@/components/kit";
import { Channels, Packages, Sources } from "@/components/packages";
import { built, facts, mb } from "@/lib/facts";
import { File, Waits } from "@/components/file";
import { ADDRESS, IMAGES, KEY_FP, OPEN, PUBLISHED, REPOSITORY_LINE } from "@/lib/links";
import { blob } from "@/lib/tree";
import { metaOf } from "@/lib/meta";

export const metadata = metaOf("/download");
const t = built.testing, by = (n: string) => t.packages.find((p) => p.name === n)!;
const sum = (re: RegExp) => t.packages.filter((p) => re.test(p.name)).reduce((a, p) => a + p.size, 0);

/** the disc that is not there yet, drawn from what the image builder already does */
function Disc() {
  const rings = [["boot menu", 122, "var(--mint)"], ["live desktop", 98, "rgb(var(--ice-rgb))"], ["package repository", 74, "rgb(var(--amber-rgb))"], ["checksums", 50, "rgb(var(--vio-rgb))"]] as const;
  return (
    <svg className="dia disc" viewBox="0 0 300 290" role="img" aria-label="An image disc with four tracks: the boot menu, the live desktop, the package repository and the checksums. It is drawn dashed because no image is published yet.">
      {rings.map(([name, r, c], i) => <g key={name}><circle cx="150" cy="140" r={r} fill="none" stroke={c} strokeOpacity=".22" strokeWidth="20" /><circle cx="150" cy="140" r={r} fill="none" stroke={c} strokeWidth="1.5" strokeDasharray="5 6" pathLength={360} transform={`rotate(${i * 40} 150 140)`} /><text x="150" y={140 - r + 4} textAnchor="middle" className="hi">{name}</text></g>)}
      <circle cx="150" cy="140" r="26" fill="var(--bg)" stroke="var(--line-hi)" /><text x="150" y="145" textAnchor="middle" className="mi">0.1.0</text>
      <text x="150" y="284" textAnchor="middle">not pressed yet</text>
    </svg>
  );
}

export default function Download() {
  return (
    <Page path="/download" facts={[["packages", t.packages.length], ["desktop", mb(sum(/^oxcy(wm|sh|greet|files|play|view|shot)/))], ["one kernel", mb(by("linux-xcyos").size)], ["system tool", mb(by("oxcy").size)], ["architecture", "x86_64"], ["image", "not yet"]]}
      jump={[["get", PUBLISHED ? "get it now" : "how to get it"], ["channel", "channels"], ["packages", "packages"], ["image", "the image"], ["check", "check a file"], ["source", "source"]]}>
      <Sub id="get" note="for a Void Linux system you are willing to break">{PUBLISHED ? "Get it today" : "How to get it"}</Sub>
      <div className="tune">
        <Card wide sig="FROM STOCK VOID // THREE LINES" k="glibc, x86_64">
          <p className="desc">There is no installer image to download yet. {PUBLISHED ? "The packages are real, signed and complete, so a stock Void install can try them from the testing channel." : "The packages are built, and the first publish puts them on the testing channel, where a stock Void install can try them."} xbps shows the key once and asks; compare it with the fingerprint below.</p>
          <Waits>Not yet: nothing is published under the name xcyOS so far. These lines work from the first publish on.</Waits>
          <Cmd label="add the repository line">{`echo '${REPOSITORY_LINE}' | sudo tee /etc/xbps.d/00-xcyos-testing.conf`}</Cmd>
          <Cmd label="read the index">sudo xbps-install -S</Cmd>
          <Cmd label="install the kernel and its settings">sudo xbps-install linux-xcyos oxcy-tuning</Cmd>
          <div className="good"><span className="k">the key to expect</span><br /><span className="ok">✓</span> signed-by xcyOS · RSA-4096 · {KEY_FP}</div>
          <p className="hint">on Zen 4 or Zen 5 take linux-xcyos-zen instead · Void&apos;s own packages come from any <Link className="ul" href="/mirrors">mirror</Link></p>
        </Card>
        <Card sig="WHAT YOU WOULD FETCH" k="MB, by part">
          <Bars rows={([["a kernel", "with its modules", by("linux-xcyos").size], ["its headers", "for DKMS drivers", by("linux-xcyos-headers").size], ["oxcyde", "compositor, shell, apps, login", sum(/^oxcy(wm|sh|greet|files|play|view|shot)/)], ["oxcy", "the system tool", by("oxcy").size], ["everything else", "defaults, keyring, greetd", sum(/^(?!oxcy(?:wm|sh|greet|files|play|view|shot)|oxcy$|linux-xcyos).*/)]] as const).map(([a, b, v]) => [a, b, v, mb(v)])} />
        </Card>
        <Card id="channel" sig="CHANNELS" k={PUBLISHED ? "live" : "waiting"}><Channels initial={t} /></Card>
      </div>

      <Sub id="packages" note={PUBLISHED ? "live from the signed index" : "from the last build"}>Every file, with its hash</Sub>
      <Card><Packages initial={t} sources={facts.templates.map((x) => x.n)} /></Card>

      <Sub id="image">The image that is coming</Sub>
      <Card>
        <div className="disc-row">
          <Disc />
          <div>
            <p className="desc"><b>Nothing is published here yet, and this page will not pretend otherwise.</b> The lab builds an image of this tree, boots every entry of its menu on BIOS and UEFI, and installs from it in six layouts. What is missing is the release build of it, and a run on real machines.</p>
            <dl className="tel">
              <dt>boots</dt><dd>into oxcyde, live, in a VM or from a USB stick</dd>
              <dt>installs</dt><dd>offline, in <Link className="ul" href="/install">{facts.steps.length} screens</Link></dd>
              <dt>carries</dt><dd>both kernels, all packages, their signatures</dd>
              <dt>checked with</dt><dd><code>oxcy iso verify</code>, written with <code>oxcy iso flash</code></dd>
              <dt>home</dt><dd>{IMAGES}, for frozen release images and their SHA-256 manifests; it does not answer yet</dd>
              <dt>size</dt><dd>unknown until it exists; the lab&apos;s own, with test tools, is 5.8 GB</dd>
            </dl>
            <div className="eco-links"><Link className="btn" href="/roadmap">what is left</Link><a className="btn" href={blob("installation/mklive/packages.xcywm.txt")}>what will be on it</a></div>
          </div>
        </div>
      </Card>

      <Sub id="check">Check a file you downloaded</Sub>
      <Card>
        <Cmd label="hash the file">sha256sum xcywm-*.x86_64.xbps</Cmd>
        <Cmd label="ask the repository what it should be">xbps-query -R -p filename-sha256 xcywm</Cmd>
        <p className="hint">xbps does both by itself on every install, and checks the signature first · <Link className="ul" href="/verify">the whole chain</Link></p>
      </Card>

      <Sub id="source">The source, beside the binaries</Sub>
      <div className="tune">
        <Card sig="GPL SOURCE BUNDLES" k="tarballs, patches, template"><Sources initial={t} /></Card>
        <Card sig="EVERYTHING ELSE" k="named by commit"><p className="desc">Every other package says which commit of the tree it was built from, and that commit is its source. <File name="release.json">release.json</File> names the one behind the whole channel.</p>{OPEN ? <Cmd label="clone the tree">{`git clone https://${ADDRESS}`}</Cmd> : <p className="hint">The tree is not open yet. Its source will be, or will come beside the packages, by the time the first one is published.</p>}</Card>
      </div>
    </Page>
  );
}
