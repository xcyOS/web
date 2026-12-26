import { Card, Html, Page, Sub, link, table } from "@/components/kit";
import { Lineage as Tree } from "@/components/sections/lineage";
import { UP } from "@/lib/links";
import { blob } from "@/lib/tree";
import { metaOf } from "@/lib/meta";

export const metadata = metaOf("/lineage");
/** [name, url, by, licence, what came from it, what became of it here] */
const FROM: readonly (readonly [string, string | undefined, string, string, string, string])[] = [
  ["Void Linux", UP.void, "the Void project", "BSD-2-Clause and each package's own", "the base system, runit, xbps, the build tools, the live image builder", "used as it comes; our packages sit beside it under their own names"],
  ["driftwm", UP.driftwm, "Klim Kostiuk and contributors", "GPL-3.0-or-later", "the infinite-canvas compositor", "xcywm"],
  ["smithay", UP.smithay, "the Smithay project", "MIT", "the library under the compositor", "a dependency of xcywm"],
  ["neri", UP.neri, "Hamza Akram", "MIT", "the pixel shell, its apps and its greeter", "xcysh, the apps, xcygreet"],
  ["yami", UP.yami, "Trendorin and contributors", "MIT", "neri's own upstream", "its security fixes, ported"],
  ["Ryoku", UP.ryoku, "the Ryoku project", "GPL-3.0", "the layout of the tree, the installer's flow, the idea of a boot guard", "written again in Rust"],
  ["Linux", "https://kernel.org/", "everyone in its log", "GPL-2.0-only", "the kernel", "linux-xcyos, two builds"],
  ["CachyOS", UP.cachyLinux, "the CachyOS team", "GPL-2.0", "the pre-patched kernel tree and the clang fix for DKMS", "the base both kernels start from"],
  ["Omarchy", UP.omarchyPkgs, "David Heinemeier Hansson", "MIT", "five reviewed kernel patches", "in both kernels"],
  ["BORE", UP.bore, "Masahito Suzuki", "GPL-2.0", "the scheduler", "on by default"],
  ["Limine", UP.limine, "the Limine project", "BSD-2-Clause", "the boot loader", "the default menu"],
  ["greetd", UP.greetd, "Kenny Levinsen", "GPL-3.0", "the login daemon", "rebuilt, with its source beside it"],
  ["hardened_malloc", UP.hardenedMalloc, "GrapheneOS", "MIT", "the hardened allocator", "a package, off until you turn it on"],
  ["nvidia-support", undefined, "Neko Void", "BSD-2-Clause", "the power rules for NVIDIA cards in laptops", "one function of oxcy follows it"],
  ["Claude Desktop builder", UP.claudeDesktop, "Bongbetic", "MIT", "the script that packs Claude Desktop for Void", "claude-desktop-xcyos, in xcyOS/apps"],
  ["the fonts", "https://openfontlicense.org/", "Google, Vercel, the Terminus, Nerd Fonts, Doto, DotGothic16 and Tiny5 authors", "OFL-1.1", "every letter the desktop draws", "each with its licence file"],
  ["elementary", UP.elementaryCursors, "elementary", "GPL-3.0", "the fallback cursor", "inside xcywm"],
];

export default function Lineage() {
  return (
    <Page path="/lineage" facts={[["projects credited here", FROM.length], ["tool and compositor", "GPL-3.0"], ["shell and app sources", "MIT"], ["the notice", "one file"], ["source beside binaries", "yes"]]}
      jump={[["roots", "four roots"], ["credits", "who made what"], ["licences", "licences"]]}>
      <Sub id="roots">Four roots</Sub>
      <Tree />
      <Sub id="credits" note={<a className="ul" href={blob("NOTICE")}>NOTICE</a>}>Who made what</Sub>
      <Card><Html html={table(["project", "by", "licence", "what came from it", "here"], FROM.map(([n, u, by, l, what, here]) => [link(u, n), by, l, what, here]))} /></Card>
      <Sub id="licences">What that asks of us, and of you</Sub>
      <div className="tune">
        <Card sig="THE CODE"><p className="desc">The system tool and the compositor are GPL-3.0-or-later. The sources of the shell, the apps and the greeter stay MIT with their copyright lines; the programs that link the compositor&apos;s protocol ship as GPL. The packaging is BSD, the kernels stay GPL-2.0. The licence texts of every crate the desktop links travel with its packages.</p></Card>
        <Card sig="THE BINARIES"><p className="desc">Every package names the commit it was built from. Every GPL package we build, oxcy, xcywm, the kernels and greetd, has a source bundle right beside it on the release: tarballs, patches, the template and vendored crates. A publish without them is refused.</p></Card>
      </div>
      <Card><p className="desc">Bugs in xcyOS belong <a className="ul" href={blob("CONTRIBUTING.md")}>here</a>, not with the projects above. None of them endorses this one.</p></Card>
    </Page>
  );
}
