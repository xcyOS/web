/* Every step comes from docs/PLAN.md, docs/DECISIONS.md, docs/LAB.md and the December audits of the
   toolchain; 1 = done in the repository or proven in the lab VM, 0 = open. The meter of a phase is the
   share of its done steps, and the brief's pipeline bar is the share over all phases. */
export type PhaseState = "done" | "now" | "next";
/** [done, title, text, source] */
export type Step = readonly [0 | 1, string, string, string];
/** [number, title, state, summary, steps, label override?] */
export type Phase = readonly [string, string, PhaseState, string, readonly Step[], string?];

export const PHASE_LABEL: Record<PhaseState, string> = { done: "complete", now: "in progress", next: "planned" };

export const ROADMAP: readonly Phase[] = [
  ["PHASE 0", "Foundation", "done", "Tear the reference distros apart, bring the Rust plane in, and get every gate green before a single image is built.", [
    [1, "Two reference ISOs torn down", "Odyssey Reise RC and Ryoku Void 1.0.9 inventoried package by package, then compared feature by feature.", "ANALYSIS.md · PARITY.md"],
    [1, "Odyssey rebuilt byte-identical", "The recreation pipeline reproduced the Reise RC image bit for bit in the local lab, and Ryoku 1.0.9 alongside it.", "RECREATION-UPDATE.md"],
    [1, "xCy toolchain in place", "One std-only Rust plane behind the xcy command: 22 crates, with 59 inherited decisions and 47 of xcyOS's own (ADR-X01 to X47).", "DECISIONS.md"],
    [1, "Native image forensics", "xcy inspect reads El Torito, MBR/GPT, squashfs and embedded kernel configs std-only; its output matched the lab's reference tools on both ISOs.", "ADR-X10"],
    [1, "The December audits", "Two audits read the tree against the real target. Every defect found is written down with its fix and the test that now catches it.", "AUDIT-2026-12-09.md"],
    [1, "Gates green, locally", "fmt, clippy on the Windows and Linux targets, 1248 tests on Windows and 1294 on Linux, xcy selftest 402 checks, the analysis tool in strict mode. No CI minutes.", "ADR-X12"],
  ]],
  ["PHASE 1", "A buildable ISO on stock Void", "now", "The tooling became a real image: pinned mklive, an offline signed repository, Limine, and boot QA that reads the serial console. Real hardware is what is left.", [
    [1, "Pinned void-mklive fork", "A pinned void-mklive with two patches: the volume label and offline repository hook, and the xcyos-kernel package option.", "FORK.md"],
    [1, "Offline repo + Limine pass", "xcy iso offline-repo builds the signed closure; xcy iso build adds the Limine pass and verifies the structure of every image it writes.", "ADR-X03"],
    [1, "The ISO builds in the lab", "One image from the 48-template overlay, built in the local lab VM, with every desktop in its offline repository.", "ADR-X18"],
    [1, "Boot QA on BIOS and UEFI", "console=ttyS0 on every live entry, so xcy iso qa --vbox reads the boot verdicts of both firmwares from a log; all seven boot menu entries are booted in turn.", "ADR-X06 · X11"],
    [1, "The installed system passes its checks", "xcy lab services: every boot service, the user's groups, the system commands and AppArmor after a reboot. 67 checks, each reported on its own.", "LAB.md"],
    [0, "Real hardware", "Nothing has run on a real machine yet: the four desktops on real GPUs and NVIDIA runtime power management come next.", "PLAN.md"],
  ]],
  ["PHASE 2", "Install, update, rollback", "done", "The Ryoku model on Void, proven in the lab VM: an offline installer, snapshotted updates, and a way back when a boot never reaches the desktop.", [
    [1, "xcy install with the screens", "Three disk strategies, three filesystems, LUKS2, two boot loaders and an optional swap file with hibernation, behind 24 steps in four languages.", "ADR-X19 · X46"],
    [1, "Installed and booted in a VM", "The install runs through the installer's own screens onto a virtual disk, powers off from the done screen, and the installed system boots.", "ADR-X33"],
    [1, "xcy update", "Detached from the terminal, resumable, with snapper snapshots before and after. An update survives a power cut in the middle.", "ADR-X05 · X25"],
    [1, "Boot guard in two stages", "Failed boots are counted from the initramfs on. Two unconfirmed boots start the last good snapshot or the rescue kernel; the menu lists the snapshots.", "ADR-X27 · X31"],
    [1, "xcy rollback and xcy track", "xcy rollback makes a snapshot the system and keeps the old root; --to TAG moves the package set to a frozen release from a signed ledger.", "ADR-X05"],
    [1, "The install matrix", "Hyprland on ext4 with GRUB, mango on xfs, labwc on btrfs with LUKS and niri on BIOS are installed and booted; an install also survives a power cut and a network cut.", "LAB.md"],
  ], "proven in the lab"],
  ["PHASE 3", "Desktop identity", "now", "One shell and one theme across four desktops, applied by xcy. The look itself is still a placeholder.", [
    [1, "The xcyOS shell", "Bar, launcher, notifications, lock, settings and switcher on Quickshell, supervised and restarted when it fails.", "ADR-X20 · X25"],
    [1, "One theme on every surface", "GTK, Qt, cursor, terminals, the boot menu, the greeter and the splash follow one theme, and a theme can be made from a wallpaper.", "ADR-X22"],
    [1, "Welcome, keys and settings", "The welcome guide, the key sheet, settings pages as data, capture, night light, clipboard, display profiles and file search.", "ADR-X26 · X30"],
    [1, "Three third-party shells", "DankMaterialShell 2.1.2, Noctalia 5.7.0 and Caelestia 2.5.0 (Hyprland only) as choices beside the xcyOS shell.", "ADR-X29"],
    [0, "Open shell checks", "The DankMaterialShell launcher key timed out in the headless test, and Caelestia has not been run: it needs Hyprland on a real GPU.", "PLAN.md"],
    [0, "Look and feel", "Palette, logo and wallpaper are still placeholders.", "PLAN.md"],
  ]],
  ["PHASE 4", "Toolchain channel", "next", "Only if it is ever needed: newer compilers as an opt-in channel, never a rebuilt base.", [
    [1, "No rebuilt toolchain today", "Hyprland 0.57.2 builds with a small patch set on the GCC 14 that Void already ships.", "ADR-X01"],
    [1, "xcy builds with Void's rust", "The workspace is pinned to Rust 1.99, the version Void packages, so the xcy package builds on Void itself.", "ADR-X13"],
    [1, "Forks shadowed, not patched in", "Own forks use ignorepkg + virtualpkg; xbps ignores linux and linux-headers so the kernel stays ours.", "ADR-X02"],
    [0, "Opt-in GCC 15 repository", "An optional repository for packages that need C++26. It waits until something needs it.", "PLAN.md"],
    [0, "Follow Void upstream", "Track whether Void moves to GCC 15 first, and drop the channel if it does.", "PLAN.md"],
    [0, "Never a patched libxbps", "Any forked package goes through ignorepkg + virtualpkg, so the package manager stays stock.", "PLAN.md"],
  ]],
  ["PHASE 5", "Hardening", "now", "Locked down without breaking it: each risky change is a trial that reverts unless you keep it.", [
    [1, "Network protection", "A firewall that starts protected, a VPN kill switch, and encrypted DNS with DNSSEC checked.", "xcy-net"],
    [1, "Device and process guards", "USB guard, an AppArmor switch and a hardened malloc option, each turned on as a trial.", "xcy-secure"],
    [1, "Secure Boot and sign-in hardware", "Secure Boot with owner keys through xcy secureboot, plus fingerprint and security-key sign-in.", "ADR-X27"],
    [1, "Evidence", "Crash capture, service logs and a redacted report bundle; SOURCE_DATE_EPOCH from the commit and xcy challenge manifests.", "xcy-challenge"],
    [0, "LUKS recovery key and TPM unlock", "A recovery key for encrypted installs and unlocking with the TPM.", "PLAN.md"],
    [0, "Hardware-only checks", "Fingerprint, FIDO2, Secure Boot and 32-bit UEFI can only be proven on real machines.", "PLAN.md"],
  ]],
];

const steps = ROADMAP.flatMap((p) => p[4]);
/** done steps, all steps and the share in percent, over the whole roadmap */
export const PIPELINE = (() => {
  const done = steps.filter((s) => s[0]).length;
  return { done, all: steps.length, pct: Math.round((done / steps.length) * 100) };
})();
