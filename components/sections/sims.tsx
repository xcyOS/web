import { SectionHead } from "../chrome";
import { BootSim, DesktopSim, InstallerSim, RollbackSim } from "../sims";

/** 01 / boot */
export function Boot() {
  return (
    <>
      <SectionHead id="boot" n="01">boot</SectionHead>
      <BootSim>
        <span className="mon-sig">SIG-01</span><span className="mon-t">Limine, then runit, then you</span>
        <span className="mon-d">BIOS and UEFI through one Limine menu, rewritten for every installed kernel with a fallback entry each, the snapshots and a rescue kernel. Then runit stage 1 and 2 to the login, while the boot guard counts the boot from the initramfs on. Live images also carry a serial console so the lab can read every boot.</span>
      </BootSim>
    </>
  );
}

/** 02 / desktop */
export function Desktop() {
  return (
    <>
      <SectionHead id="desktop" n="02">desktop</SectionHead>
      <DesktopSim>
        <span className="mon-sig">SIG-02</span><span className="mon-t">Four ways to lay out windows</span>
        <span className="mon-d">The three compositors of the mainstream image, and labwc. niri scrolls columns on an endless strip. Hyprland builds on stock Void with the OCO patch set instead of a rebuilt toolchain. mango tiles a master and a stack with tags. labwc stacks windows, runs the live session of both images and draws in software where there is no working 3D. The xcyOS shell, a Quickshell front end over <code>xcy shell</code>, runs on all four. The premier image has a fifth answer, syndr with yarro: the next section.</span>
      </DesktopSim>
    </>
  );
}

/** 04 / rollback */
export function Rollback() {
  return (
    <>
      <SectionHead id="rollback" n="04">rollback</SectionHead>
      <RollbackSim>
        <div className="pf"><span className="pk">filesystem</span><span className="pv">btrfs · @ @home @snapshots @log @cache</span></div>
        <div className="pf"><span className="pk">before/after</span><span className="pv">every xcy update · resumable</span></div>
        <div className="pf"><span className="pk">releases</span><span className="pv">xcy rollback --to TAG · signed ledger</span></div>
        <div className="pf"><span className="pk">boot guard</span><span className="pv">failed boots start the last good snapshot</span></div>
        <div className="pf"><span className="pk">encryption</span><span className="pv">LUKS2 optional</span></div>
        <div className="pf"><span className="pk">lab</span><span className="pv">15 guard and rollback checks in the VM</span></div>
        <p className="hint">click a snapshot to roll back to it</p>
      </RollbackSim>
    </>
  );
}

/** 09 / install */
export function Install() {
  return (
    <>
      <SectionHead id="install" n="09">install</SectionHead>
      <InstallerSim>
        <span className="mon-sig">SIG-06</span><span className="mon-t">Two images, each live and installer</span>
        <span className="mon-d">Boot either image into the labwc live desktop with VM guest agents already on, then start the installer, there or on a bare console. Its 24 steps follow Ryoku&apos;s flow, rewritten in Rust: whole disk, beside another system or by shrinking a partition; btrfs with snapshots, ext4 or xfs; LUKS2; Limine or GRUB. It offers the desktops its image carries (syndr and labwc on premier, shown here), installs them offline from the signed repository on the image, and trusts only the keys the image was built with.</span>
      </InstallerSim>
    </>
  );
}
