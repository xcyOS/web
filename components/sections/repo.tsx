import { Fx } from "../fx";
import { File, Waits } from "../file";
import { LivePackages } from "../live";
import { built } from "@/lib/facts";
import { CHANNEL, KEY_FP, LEDGER, LEDGER_JSON, PUBLISHED, RELEASES, REPOSITORY_LINE } from "@/lib/links";
import { blob, tree } from "@/lib/tree";

// Sources: release/README.md, docs/DECISIONS.md (ADR-X66, X73), the oxcy-keyring template and
// the assets of the testing and ledger releases of xcyOS/pkgs.

/** 08 / repository: the signed xbps repository, channel by channel, package by package */
export function Repo() {
  return (
    <>
      <div className="tune">
        <div className="card tn tn-w fx rv"><Fx />
          <div className="tn-h"><span className="mon-sig">CHANNELS {"//"} ONE DELIVERY PATH</span><span className="k">GitHub Releases of <a className="ul" href={RELEASES}>xcyOS/pkgs</a> · <a className="ul" href={blob("release/README.md")}>release/README.md</a></span></div>
          <dl className="tel">
            <dt><a className="ul" href={CHANNEL("testing")}>testing</a></dt><dd>{PUBLISHED ? <><span className="led live" /> <LivePackages built={built.testing.packages.length} /> packages, the index and <File name="release.json">release.json</File> · published first</> : <><span className="led plan" /> waits for the first publish · the lab builds its {built.testing.packages.length} packages from this tree</>}</dd>
            <dt><a className="ul" href={CHANNEL("stable")}>stable</a></dt><dd>{PUBLISHED ? <><span className="led live" /> v0.1.0, the very files of testing · what installs follow</> : <><span className="led plan" /> what installs follow · nothing promoted yet: <code>oxcy repo promote --release v0.1.0</code> moves testing over unchanged</>}</dd>
            <dt>{PUBLISHED ? <a className="ul" href={LEDGER}>ledger</a> : "ledger"}</dt><dd>every frozen release, in {PUBLISHED ? <a className="ul" href={LEDGER_JSON}>index.json</a> : "index.json"} · <code>oxcy track</code> and <code>oxcy rollback --to TAG</code> read it</dd>
            <dt>key</dt><dd>RSA-4096 · signed-by xcyOS · <span className="nb">{KEY_FP}</span></dd>
            <dt>keyring</dt><dd><a className="ul" href={tree("system/srcpkgs/oxcy-keyring")}>oxcy-keyring</a> ships the key&apos;s plist and the repository line · publish refuses any other key</dd>
            <dt>publish</dt><dd>packages first, the index last, read back and checked · a cut-off publish resumes from its own signed index</dd>
            <dt>source</dt><dd>the GPL packages we build, oxcy, xcywm, the kernels, greetd and appbench, have their source bundle beside them (<code>-source.tar</code>)</dd>
            <dt>revisions</dt><dd>changed inputs under the same revision are refused: a client never updates a package whose revision did not move</dd>
          </dl>
          <div className="eco-links">{PUBLISHED ? <><a className="btn" href={CHANNEL("testing")}>testing release</a><a className="btn" href={LEDGER}>ledger</a></> : null}<a className="btn" href={RELEASES}>{PUBLISHED ? "all releases" : "where releases will appear"}</a>{PUBLISHED ? <File name="x86_64-repodata" className="btn">x86_64-repodata</File> : null}</div>
        </div>

        <div className="card vf tn-w fx rv"><Fx />
          <div className="vf-h"><span className="mon-sig">TRY IT {"//"} ON A VOID YOU CAN BREAK</span><span className="mt">The testing channel, from stock Void</span></div>
          <Waits>These lines work from the first publish on; nothing is out under the name xcyOS yet.</Waits>
          <p className="desc">On a Void Linux system (glibc, runit) you are willing to break. xbps asks you to trust the key once; compare its fingerprint with the one above. There is no image yet, and nothing here is meant for a machine you depend on.</p>
          <div className="cmd fx"><Fx /><span className="ps">$</span><span className="cx" tabIndex={0} aria-label="the repository line, scrolls sideways"> echo &apos;{REPOSITORY_LINE}&apos; | sudo tee /etc/xbps.d/00-xcyos-testing.conf</span><button className="cp">copy</button></div>
          <div className="cmd fx"><Fx /><span className="ps">$</span> sudo xbps-install -S oxcy-base oxcyde<button className="cp">copy</button></div>
          <div className="cmd fx"><Fx /><span className="ps">$</span> sudo xbps-install linux-xcyos oxcy-tuning<button className="cp">copy</button></div>
          <p className="hint">an installed xcyOS switches with <code>sudo oxcy track testing</code> and back with <code>sudo oxcy track stable</code></p>
        </div>
      </div>
    </>
  );
}
