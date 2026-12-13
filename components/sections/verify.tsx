import { Fx, SectionHead } from "../chrome";

/** 10 / verify: the commands that prove an image and a machine (copy buttons are wired in lib/effects.ts) */
export function Verify() {
  return (
    <>
      <SectionHead id="verify" n="10">verify</SectionHead>
      <div className="verify cv">
      <div className="card vf fx rv"><Fx />
      <div className="vf-h"><span className="mon-sig">01 // BEFORE BOOT</span><span className="mt">Is this image ours?</span></div>
      <p className="desc">Each release image is built with a signed <code>xcyos-challenge.json</code>: the sha256 of the image, of every package on it, and of each template that built them, pinned to one <code>SOURCE_DATE_EPOCH</code>.</p>
      <div className="cmd fx"><Fx /><span className="ps">$</span> gpg --verify xcyos-premier-&lt;date&gt;.iso.sig<button className="cp">copy</button></div>
      <div className="cmd fx"><Fx /><span className="ps">$</span> sha256sum -c xcyos-premier-&lt;date&gt;.iso.sha256<button className="cp">copy</button></div>
      <div className="cmd fx"><Fx /><span className="ps">$</span> xcy challenge verify xcyos-challenge.json<button className="cp">copy</button></div>
      </div>
      <div className="card vf fx rv"><Fx />
      <div className="vf-h"><span className="mon-sig">02 // ON THE MACHINE</span><span className="mt">Is this machine healthy?</span></div>
      <p className="desc">Read-only checks first, fixes only when you ask: <code>xcy doctor</code> reads the running system and <code>xcy verify</code> compares the installed set with what the system chose. Anyone can rebuild a package from the manifest and get a separate signed attestation.</p>
      <div className="cmd fx"><Fx /><span className="ps">$</span> xcy doctor<button className="cp">copy</button></div>
      <div className="cmd fx"><Fx /><span className="ps">$</span> xcy verify<button className="cp">copy</button></div>
      <div className="cmd fx"><Fx /><span className="ps">$</span> xcy challenge rebuild syndr<button className="cp">copy</button></div>
      <div className="good"><span className="k">what good looks like</span><br /><span className="ok">✓</span> gpg: Good signature from &quot;xcyOS Releases&quot;<br /><span className="ok">✓</span> xcyos-premier-&lt;date&gt;.iso: OK</div>
      </div>
      </div>
    </>
  );
}
