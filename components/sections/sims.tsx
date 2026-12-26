import { DesktopShow } from "../desktop-show";
import { BootSim, InstallerSim, RollbackSim } from "../sims";
import { facts } from "@/lib/facts";
import { blob, tree } from "@/lib/tree";

/** 01 / boot */
export function Boot() {
  return (
    <>
      <BootSim>
        <span className="mon-sig">SIG-01</span><span className="mon-t">Limine, then runit, then the login screen</span>
        <span className="mon-d">BIOS and UEFI through one Limine menu that <code>oxcy boot update</code> rewrites for every installed kernel: the Zen kernel first where the CPU has every Zen 4 flag, a fallback entry for each, the portable kernel, Void&apos;s gcc-built <code>linux6.12</code> as the rescue entry, and the snapshots. Then runit stage 1 and 2, while the boot guard counts the boot from the initramfs on, and greetd starts <a className="ul" href={tree("xcywm/login")}>xcygreet</a>. Code: <a className="ul" href={tree("tools/crates/oxcy-boot")}>oxcy-boot</a>.</span>
      </BootSim>
    </>
  );
}

/** 02 / desktop */
export function Desktop() {
  return (
    <>
      <DesktopShow>
        <span className="mon-sig">SIG-02</span><span className="mon-t">The real shell, on one canvas</span>
        <span className="mon-d">xcywm has no workspaces and no tiling. Windows keep the size they were given on an infinite plane, and the screen is a camera over it: a flick pans until friction stops it, <code>Mod</code>+arrow jumps to the nearest window, windows that touch snap into a cluster that resizes as one, <code>Mod+M</code> maximizes with the neighbours still attached, and <code>Mod+W</code> zooms out to fit everything. Every trackpad gesture has a mouse, keyboard and touch twin. Every bar, panel and window here was drawn by xcysh and the apps themselves, with made-up data; only the wallpaper and the camera belong to this page. Bindings: <a className="ul" href={blob("xcywm/compositor/README.md")}>xcywm/compositor/README.md</a>.</span>
      </DesktopShow>
    </>
  );
}

/** 04 / rollback */
export function Rollback() {
  return (
    <>
      <RollbackSim>
        <div className="pf"><span className="pk">filesystem</span><span className="pv">btrfs · @ @home @snapshots @log @cache</span></div>
        <div className="pf"><span className="pk">before/after</span><span className="pv">every oxcy update · resumable</span></div>
        <div className="pf"><span className="pk">no snapshot?</span><span className="pv">the replaced packages, kept offline</span></div>
        <div className="pf"><span className="pk">boot guard</span><span className="pv">snapshot · previous packages · rescue kernel</span></div>
        <div className="pf"><span className="pk">releases</span><span className="pv">oxcy rollback --to TAG · signed ledger</span></div>
        <div className="pf"><span className="pk">encryption</span><span className="pv">LUKS2 optional</span></div>
        <p className="hint">click a snapshot to roll back to it · code: <a className="ul" href={tree("tools/crates/oxcy-boot/src")}>oxcy-boot/src</a></p>
      </RollbackSim>
    </>
  );
}

/** 10 / install */
export function Install() {
  return (
    <>
      <InstallerSim>
        <span className="mon-sig">SIG-10</span><span className="mon-t">{facts.steps.length} screens, then one install</span>
        <span className="mon-d">The full image boots into oxcyde as a live desktop with the VM guest agents already on, and <code>oxcy install --guided</code> starts there or on a bare console. Its {facts.steps.length} screens follow Ryoku&apos;s flow, written again in Rust: keyboard, locale, hardware, graphics, apps, the disk (whole, alongside another system, or by shrinking a partition), btrfs with snapshots, ext4 or xfs, LUKS2, Limine or GRUB, accounts, review. The medium is hashed on every CPU before the disk is touched, and every package installs offline from the signed repository on the image. The small online image starts the same installer on a text console and downloads the packages, with the same signatures checked. Code: <a className="ul" href={tree("tools/crates/oxcy-install")}>oxcy-install</a>.</span>
      </InstallerSim>
    </>
  );
}
