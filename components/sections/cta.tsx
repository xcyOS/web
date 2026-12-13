import { Fx } from "../chrome";

/** the closing card */
export function Cta() {
  return (
    <>
      <section className="cta card fx rv"><Fx />
      <div>
      <div className="k">next signal</div>
      <div className="cta-t">the first boot on real hardware</div>
      <p className="desc">The lab image builds, installs, updates and rolls back in the VM. Next: the premier and mainstream images through the same lab, then syndr and the other desktops on real GPUs, a final palette, logo and wallpaper, and a release repository with image hosting. Follow along on the devblog.</p>
      </div>
      <div className="cta-a">
      <a className="btn" href="https://xcy.cx/devblog">devblog →</a>
      <a className="btn" href="https://github.com/xcyOS">github →</a>
      </div>
      </section>
    </>
  );
}
