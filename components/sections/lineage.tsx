import { Fx } from "../fx";
import { UP } from "@/lib/links";
import { blob } from "@/lib/tree";

/** 13 / lineage: whose work xcyOS is built on, as NOTICE records it */
export function Lineage() {
  return (
    <>
      <div className="lineage">
      <div className="card lin fx rv"><Fx /><div className="lin-h"><a className="lin-n" href={UP.void}>VOID</a><span className="k">the base</span></div>
      <ul><li>glibc, runit, xbps, stock</li><li>xbps-src and void-packages</li><li>void-mklive, pinned and patched</li><li>the seed kernel config</li><li>linux6.12 as the rescue kernel</li></ul></div>
      <div className="card lin fx rv"><Fx /><div className="lin-h"><a className="lin-n" href={UP.ryoku}>RYOKU · ODYSSEY</a><span className="k">ideas, written again</span></div>
      <ul><li>the pillar layout of the tree</li><li>the materialize/doctor delivery contract</li><li>an installer-first live image</li><li>a boot guard and snapshot menu</li><li>signed challenge manifests</li></ul></div>
      <div className="card lin fx rv"><Fx /><div className="lin-h"><a className="lin-n" href={UP.driftwm}>DRIFTWM · NERI · YAMI</a><span className="k">the desktop&apos;s roots</span></div>
      <ul><li>driftwm: the canvas compositor</li><li>smithay underneath it</li><li>neri: the pixel shell and apps</li><li>yami: neri&apos;s upstream, its fixes</li><li>the greeter, from both</li></ul></div>
      <div className="card lin fx rv"><Fx /><div className="lin-h"><a className="lin-n" href={UP.cachyLinux}>CACHYOS · BORE</a><span className="k">the kernel&apos;s sources</span></div>
      <ul><li>the pre-patched kernel tree</li><li>BORE by Masahito Suzuki</li><li>the clang DKMS fix</li><li>ADIOS and the CPU menu</li><li>five Omarchy picks, reviewed</li></ul></div>
      <svg className="lin-merge" viewBox="0 0 800 70" preserveAspectRatio="none" aria-hidden="true"><path d="M100 0 C100 40 400 30 400 70 M300 0 C300 36 400 34 400 70 M500 0 C500 36 400 34 400 70 M700 0 C700 40 400 30 400 70" /></svg>
      <div className="card lin-out fx rv"><Fx /><span className="lin-n big">xcyOS</span><span className="k">stock void underneath · one desktop on top · every part credited in <a className="ul" href={blob("NOTICE")}>NOTICE</a></span></div>
      </div>
    </>
  );
}
