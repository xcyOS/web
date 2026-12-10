import { Fx, SectionHead } from "../chrome";

/** 12 / lineage: what each ancestor contributed */
export function Lineage() {
  return (
    <>
      <SectionHead id="lineage" n="12">lineage</SectionHead>
      <div className="lineage cv">
      <div className="card lin fx rv"><Fx /><div className="lin-h"><span className="lin-n">RYOKU</span><span className="k">void 1.0.9</span></div>
      <ul><li>installer-first live image</li><li>offline signed repo on the ISO</li><li>limine, snapshots, a boot guard</li><li>serial console for testing</li><li>the installer&apos;s screens, rewritten in Rust</li></ul></div>
      <div className="card lin fx rv"><Fx /><div className="lin-h"><span className="lin-n">ODYSSEY</span><span className="k">2027 reise rc</span></div>
      <ul><li>owning the kernel</li><li>forks shadowed with ignorepkg + virtualpkg</li><li>several desktops</li><li>a settings centre</li><li>hyprland on void, patched</li></ul></div>
      <div className="card lin fx rv"><Fx /><div className="lin-h"><span className="lin-n">NEKO · D77</span><span className="k">void spins</span></div>
      <ul><li>kernel choice</li><li>a rescue kernel in the boot menu</li><li>a DKMS build that is checked</li><li>hygiene checks for the image</li></ul></div>
      <div className="card lin fx rv"><Fx /><div className="lin-h"><span className="lin-n">xCy</span><span className="k">rust toolchain</span></div>
      <ul><li>the xcy rust plane</li><li>overlay-first packaging</li><li>111 recorded decisions</li><li>the kernel templates</li><li>signed challenge manifests</li></ul></div>
      <svg className="lin-merge" viewBox="0 0 800 70" preserveAspectRatio="none" aria-hidden="true"><path d="M100 0 C100 40 400 30 400 70 M300 0 C300 36 400 34 400 70 M500 0 C500 36 400 34 400 70 M700 0 C700 40 400 30 400 70" /></svg>
      <div className="card lin-out fx rv"><Fx /><span className="lin-n big">xcyOS</span><span className="k">stock void underneath · our overlay on top · every update reversible</span></div>
      </div>
    </>
  );
}
