import Link from "next/link";
import { Finder } from "@/components/finder";
import { Card, Cmd, Flow, Html, Page, Sub } from "@/components/kit";
import { chipsOf, gateList, gateWall } from "@/components/lists";
import { Verify as Cards } from "@/components/sections/verify";
import { built, facts, num } from "@/lib/facts";
import { Waits } from "@/components/file";
import { KEY_FP, PACKAGES, PUBLISHED } from "@/lib/links";
import { blob } from "@/lib/tree";
import { metaOf } from "@/lib/meta";

export const metadata = metaOf("/verify");

export default function Verify() {
  return (
    <Page path="/verify" facts={[["signing keys", 1], [PUBLISHED ? "signed packages" : "packages built", built.testing.packages.length], ["gates", facts.gates.length], ["tests", num(facts.testsAll)], ["hosted CI", "none"], ["key", <>RSA <small>4096</small></>]]}
      jump={[["chain", "the chain"], ["check", "check it yourself"], ["byhand", "with plain tools"], ["gates", "the gates"]]}>
      <Sub id="chain">From a commit to your disk</Sub>
      <Card>
        <Flow label="the chain of trust" steps={[["commit", "The template pins every source by SHA-256.", "distfiles"], ["build", "The inputs become one digest; the same digest is never built twice.", "build ledger"], ["sign", "Each package gets a .sig2 from the one key the keyring ships.", "RSA-4096"], ["index", "The index holds every package's hash and is signed itself.", "x86_64-repodata"], ["install", "xbps checks the signature and the hash before it unpacks.", "oxcy-keyring"], ["machine", "Every installed file can be compared with its package.", "oxcy audit"]]} />
      </Card>

      <Sub id="check">Check it yourself</Sub>
      <Cards />

      <Sub id="byhand">With nothing of ours</Sub>
      <Card>
        <p className="desc" style={{ marginBottom: 12 }}>You do not need our tool to check our files. The release says which commit it was built from and the hash of its index; the index says the hash of every package.</p>
        <Cmd label="read the release file">{`curl -sL ${PACKAGES}/release.json`}</Cmd>
        <Cmd label="hash the index">{`curl -sL ${PACKAGES}/x86_64-repodata | sha256sum`}</Cmd>
        <Waits>These two answer from the first publish on.</Waits>
        <div className="good"><span className="k">{PUBLISHED ? "what the index hashed to when this page was built" : "what the index of the last build hashed to"}</span><br /><span className="ok">✓</span> {built.testing.sha256}<br /><span className="ok">✓</span> commit {built.testing.commit.slice(0, 12)} · key {KEY_FP}</div>
        <p className="hint">the hash of every single package is on the <Link className="ul" href="/download">download page</Link>{PUBLISHED ? ", read from the live index" : ""}</p>
      </Card>

      <Sub id="gates" note={<a className="ul" href={blob("tools/crates/oxcy-ops/src/selftest.rs")}>selftest.rs</a>}>What has to pass before anything ships</Sub>
      <Card>
        <p className="desc" style={{ marginBottom: 14 }}><code>oxcy selftest</code> runs all of these side by side on the machine in front of you. There is no hosted CI to trust, and every bug that was fixed left a gate or a test behind.</p>
        <Html html={gateWall()} />
        <Finder label="filter gates, e.g. kernel or signed" unit="gates" count={facts.gates.length} chips={chipsOf(facts.gates, (g) => g.area)} />
        <Html html={gateList()} />
      </Card>
    </Page>
  );
}
