import { Fx } from "../fx";
import { KEY_FP } from "@/lib/links";
import { tree } from "@/lib/tree";

/** 11 / verify: the commands that prove a package, an image and a machine (copy buttons are wired in lib/effects.ts) */
export function Verify() {
  return (
    <>
      <div className="verify">
      <div className="card vf fx rv"><Fx />
      <div className="vf-h"><span className="mon-sig">01 // BEFORE IT RUNS</span><span className="mt">Is this ours?</span></div>
      <p className="desc">Every package is signed with one RSA-4096 key; xbps checks each <code>.sig2</code> against the key <code>oxcy-keyring</code> ships. Every image is written with its sha256 and checked for its boot structure, and a signed <code>oxcy-challenge.json</code> pins the sha256 of the image, of every package on it and of each template that built them.</p>
      <div className="cmd fx"><Fx /><span className="ps">$</span> xbps-query -R --show oxcy-keyring<button className="cp">copy</button></div>
      <div className="cmd fx"><Fx /><span className="ps">$</span> oxcy iso verify oxcy-&lt;date&gt;.iso<button className="cp">copy</button></div>
      <div className="cmd fx"><Fx /><span className="ps">$</span> oxcy challenge verify oxcy-challenge.json<button className="cp">copy</button></div>
      <div className="good"><span className="k">the key to expect</span><br /><span className="ok">✓</span> signed-by xcyOS · RSA-4096<br /><span className="ok">✓</span> {KEY_FP}</div>
      </div>
      <div className="card vf fx rv"><Fx />
      <div className="vf-h"><span className="mon-sig">02 // ON THE MACHINE</span><span className="mt">Is this machine healthy?</span></div>
      <p className="desc">Read-only checks first, fixes only when you ask: <code>oxcy doctor</code> reads the running system, <code>oxcy verify</code> compares the installed set with what the system chose, <code>oxcy audit</code> checks the package database against the files on disk. Anyone can rebuild a package from the manifest and get a separate signed attestation. Code: <a className="ul" href={tree("tools/crates/oxcy/src/challenge")}>oxcy/src/challenge</a>, <a className="ul" href={tree("tools/crates/oxcy/src/audit")}>oxcy/src/audit</a>.</p>
      <div className="cmd fx"><Fx /><span className="ps">$</span> oxcy doctor<button className="cp">copy</button></div>
      <div className="cmd fx"><Fx /><span className="ps">$</span> oxcy verify<button className="cp">copy</button></div>
      <div className="cmd fx"><Fx /><span className="ps">$</span> oxcy challenge rebuild xcywm<button className="cp">copy</button></div>
      </div>
      </div>
    </>
  );
}
