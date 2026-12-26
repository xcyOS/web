import { BRAND } from "@/lib/brand.mjs";
import namesakes from "@/lib/data/namesakes.json";
import Link from "next/link";
import { Card, Cmd, Html, Page, Sub, link, table } from "@/components/kit";
import { INDEPENDENT } from "@/components/chrome";
import { LicenceTexts } from "@/components/licences";
import { ISSUES, OPEN, PUBLISHED, RELEASES, REPO, SECURITY, SITE_REPO } from "@/lib/links";
import { blob, tree } from "@/lib/tree";
import { metaOf } from "@/lib/meta";

/** who else goes by a name, for the names this was looked up for */
const NAMESAKES: Record<string, string> = namesakes;
export const metadata = metaOf("/legal");

/** Terms by part, as NOTICE has them: [part, path in the tree, terms, what else to know] */
const TERMS: readonly (readonly [part: string, path: string, terms: string, note: string])[] = [
  ["oxcy, the system tool", "tools", "GPL-3.0-or-later", "the installer is part of it"],
  ["xcywm, the compositor", "xcywm/compositor", "GPL-3.0-or-later", "and the protocol the other programs speak to it"],
  ["xcysh, the shell", "xcywm/shell", "MIT sources", "ships as GPL-3.0-or-later, because it links that protocol"],
  ["the apps", "xcywm/apps", "MIT sources", "xcyshot links the protocol too, and ships as GPL-3.0-or-later"],
  ["xcygreet, the login screen", "xcywm/login", "MIT", "ships as MIT too"],
  ["package templates", "system/srcpkgs", "BSD-2-Clause", "like Void's own; the software a template builds keeps its licence"],
  ["the image builder's patches", "installation/mklive", "BSD-2-Clause", "like void-mklive"],
  ["both kernels", "system/srcpkgs/linux-xcyos", "GPL-2.0", "Linux, with the patches named in the recipe"],
  ["the fonts", "xcywm/shell/fonts", "OFL-1.1", "each with its own licence file"],
  ["the mark and the drawn pictures", "docs/assets", "GPL-3.0-or-later", "the name and the mark have rules of their own, above"],
];

export default function Legal() {
  return (
    <Page path="/legal" facts={[["part of Void Linux", "no"], ["licences by part", new Set(TERMS.map((t) => t[2].replace(" sources", ""))).size], ["source code", OPEN ? "public" : "not yet open"], ["source offer", "3 years"]]}
      jump={[["names", "names"], ["licences", "licences"], ["source", "source code"]]}>
      <Sub id="names">Names</Sub>
      <div className="tune">
        <Card sig="WHAT XCYOS IS"><p className="desc">{INDEPENDENT}</p><p className="desc">Void Linux and every other project and product named on this site belong to their owners. Naming one here means neither that we speak for it nor that it endorses us.</p></Card>
        <Card sig="WHAT IT IS NOT"><p className="desc">xcyOS is an operating system. {NAMESAKES[BRAND.system] ?? "It has no connection with any company that has a similar name."}</p><p className="desc">If you change xcyOS and give the result to others, give it a name and a logo of its own, so that nobody takes it for this one. {OPEN ? <><a className="ul" href={blob("TRADEMARKS.md")}>TRADEMARKS.md</a> says what you may do with the name without asking, and which files carry it.</> : "Saying that something runs on, is made for or is based on xcyOS needs no permission, as long as it is true and does not look official."}</p></Card>
      </div>

      <Sub id="licences" note={OPEN ? <a className="ul" href={blob("NOTICE")}>NOTICE</a> : undefined}>Licences</Sub>
      <Card><Html html={table(["part", "terms", "to know"], TERMS.map(([part, path, terms, note]) => [link(tree(path), part), terms, note]))} /></Card>
      <Card><p className="desc">There is no single licence for all of xcyOS. The table covers what we wrote or changed; every other package keeps its own licence. On an installed system its texts are in <code>/usr/share/licenses</code>, and this names it:</p><Cmd label="ask for a package's licence">xbps-query -p license PACKAGE</Cmd><p className="desc">{OPEN ? <>NOTICE has the exact split, the fonts and pictures, and everyone whose work is in here. <a className="ul" href={blob("THIRD_PARTY_LICENSES.md")}>THIRD_PARTY_LICENSES.md</a> has the full texts for Void&apos;s tools and says where the others are. </> : null}The <Link className="ul" href="/lineage">lineage page</Link> {OPEN ? "tells the same story in short" : "says whose work is in here"}. The code of this site is MIT{SITE_REPO ? <>, in <a className="ul" href={SITE_REPO}>its own repository</a></> : null}.</p></Card>

      <div className="tune">
        <Card sig="NOT FREE SOFTWARE" k="named, and left as it came"><p className="desc">The full image holds a few parts from Void that may be passed on but are not free, unchanged: the NVIDIA drivers, and in its offline repository Steam and Intel&apos;s microcode. The image lists them in <code>/usr/share/xcyos/NONFREE.txt</code>.</p><p className="desc">Unless you say no, the installer also builds <Link className="ul" href="/wiki/claude-desktop">Claude Desktop</Link>, which is Anthropic&apos;s own proprietary program. It is downloaded from Anthropic on your machine and is on no image of ours; <code>--no-claude-desktop</code> leaves it out.</p></Card>
        <Card sig="ON THIS SITE" k="the texts"><p className="desc">The files, documents and changes of xcyOS shown here are GPL-3.0-or-later, with MIT and BSD-2-Clause parts, as its <a className="ul" href="/licenses/NOTICE.txt">NOTICE</a> says.</p><LicenceTexts /><p className="desc">What the site itself is built with is in <a className="ul" href="/licenses/THIRD-PARTY-NOTICES.txt">its own list of notices</a>. The map outline is from Natural Earth, in the public domain.</p></Card>
      </div>

      <Sub id="source">Source code</Sub>
      <div className="tune">
        <Card sig="WHERE IT IS"><p className="desc">Everything we write is in <a className="ul" href={REPO}>one {OPEN ? "public " : ""}repository</a>{OPEN ? "" : ", which is not open yet"}. {PUBLISHED ? "Each package we publish names the commit it was built from." : "No package and no image is published from it yet. Each package will name the commit it was built from."} The GPL packages we build have their complete source beside them, on the <a className="ul" href={RELEASES}>same release</a>. Void&apos;s own packages come from Void unchanged; their templates are in <a className="ul" href="https://github.com/void-linux/void-packages">void-packages</a>.</p><p className="desc">An image is released with the source of its free packages beside it, in volumes named like <code>NAME-source.tar.00</code>. The image says so itself, in <code>/usr/share/doc/xcyos/SOURCE_OFFER.txt</code>.</p></Card>
        <Card sig="A WRITTEN OFFER" k="three years"><p className="desc">For three years after we distribute an image or a package, we give the complete corresponding source of any GPL or LGPL part of it to anyone who asks, for no more than the cost of providing it.</p><p className="desc">To ask, <a className="ul" href={ISSUES}>open an issue at the package repository</a> and say which image or package you have. If it should not be public, <a className="ul" href={SECURITY}>write to us privately</a> there.</p></Card>
      </div>
    </Page>
  );
}
