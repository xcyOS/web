import { Card, Flow, Page, Sub } from "@/components/kit";
import { Arcs } from "@/components/arcs";
import { Channels, Packages, Sources } from "@/components/packages";
import { Repo as Cards } from "@/components/sections/repo";
import { built, facts, mb, later } from "@/lib/facts";
import { File } from "@/components/file";
import { KEY_FP, PUBLISHED } from "@/lib/links";
import { blob } from "@/lib/tree";
import { metaOf } from "@/lib/meta";

export const metadata = metaOf("/repo");
const t = built.testing;

export default function Repo() {
  return (
    <Page path="/repo" facts={[["packages", t.packages.length], ["to download, all of it", mb(t.packages.reduce((a, p) => a + p.size, 0))], ["signing key", <>RSA <small>4096</small></>], ["channels", 2], ["templates", facts.templates.length], ["unsigned files", 0]]}
      jump={[["channels", "channels"], ["path", "a package's way"], ["use", "use it"], ["needs", "what needs what"], ["packages", "packages"], ["rules", "rules"]]}>
      <Sub id="channels" note={PUBLISHED ? "live from the releases" : "nothing is published yet"}>Where the channels stand</Sub>
      <Card><Channels initial={t} later={later} /></Card>
      <Sub id="path" note={<a className="ul" href={blob("release/README.md")}>release/README.md</a>}>A package&apos;s way to you</Sub>
      <Card><Flow label="from a template to an installed package" steps={[["build", "Once, in dependency order. Unchanged inputs are reused.", "oxcy repo build"], ["hold back", "A library changed and a user of it was not rebuilt? Nothing goes up.", "oxcy repo staged"], ["lint", "Signatures, licences, revisions, sources.", "oxcy repo lint"], ["testing", "Packages first, the index last, then read back and compared.", "oxcy repo publish"], ["the lab", "Installs, updates, power cuts, rollbacks.", "oxcy lab cycle"], ["stable", "The same files, unchanged, frozen in the ledger.", "oxcy repo promote"]]} /></Card>
      <Sub id="use">Use it</Sub>
      <Cards />
      <Sub id="needs" note="point at a package">What needs what</Sub>
      <Card sig={PUBLISHED ? "INSIDE THE CHANNEL" : "INSIDE THE LAST BUILD"} k="an arc is a dependency"><Arcs initial={t} /></Card>
      <Sub id="packages" note={PUBLISHED ? "live from the signed index" : "from an earlier build; the sizes will change"}>Every package</Sub>
      <Card><Packages initial={t} sources={facts.templates.map((x) => x.n)} /></Card>
      <Sub id="rules">Rules a client can rely on</Sub>
      <div className="tune">
        <Card sig="A REVISION NEVER LIES"><p className="desc">xbps never replaces a package whose version and revision did not move. So changed inputs under the same revision are refused at build time, and lab snapshots can never be published.</p></Card>
        <Card sig="A RELEASE NEVER CHANGES"><p className="desc">A tag is frozen once, with the hash of its index in the ledger. <code>oxcy rollback --to TAG</code> checks that hash before it moves a single package.</p></Card>
        <Card sig="THE SOURCE COMES ALONG" k="beside the binaries"><Sources initial={t} /></Card>
        <Card sig="ONE KEY" k="oxcy-keyring"><p className="desc">signed-by xcyOS, fingerprint</p><p className="pre">{KEY_FP}</p><p className="desc">Publishing with any other key is refused. <File name="x86_64-repodata">The index</File> is signed with it as well.</p></Card>
      </div>
    </Page>
  );
}
