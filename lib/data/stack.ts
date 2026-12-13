/** how far a part of the stack has come: tested in the lab VM, built, or still open */
export type StackState = "live" | "dev" | "plan";
/** [name, kind, version, state, note, url, description, tags] */
export type StackItem = readonly [string, string, string, StackState, string, string, string, readonly string[]];

export const STACK_LABEL: Record<StackState, readonly [led: string, label: string]> = {
  live: ["led live", "LAB-TESTED"],
  dev: ["led dev", "BUILT"],
  plan: ["led plan", "OPEN"],
};

export const STACK: readonly StackItem[] = [
  ["XCY", "toolchain", "0.9.0", "live", "49 gates · 432 checks", "xcy://xcy", "The operating plane: build, sync, images, install, update, rollback, settings and the VM lab. One std-only Rust workspace of 22 crates, zero crates from outside. Its gates run side by side, and a failed run leaves an incident with its likely causes.", ["RUST", "STD-ONLY", "OFFLINE"]],
  ["XCYOS-KERNEL", "kernel", "7.3.8", "live", "boots in every lab run", "xcy://kernel", "Custom Void kernel optimized for Zen 4 and Zen 5, with CachyOS and Omarchy patches cherry-picked. Renamed and shadowed so Void's linux never overwrites it; Void's LTS kernel can sit beside it as a rescue entry.", ["CACHYOS", "OMARCHY", "ZEN 4/5", "BORE"]],
  ["IMAGES", "iso", "premier + mainstream", "dev", "defined · not booted yet", "xcy://iso", "Two images from one source tree. Premier carries syndr, yarro and xcy-login and is what xcy iso build makes; mainstream carries niri, Hyprland and mango with their shells. labwc is the live session of both. The split is covered by the toolchain's tests; neither image has been built and booted in the lab yet.", ["XCY ISO BUILD", "--EDITION", "LIMINE"]],
  ["LABWC", "desktop", "0.20.3", "live", "the live desktop", "xcy://session/labwc", "The desktop both images boot into, and the fallback every install gets: on a machine without working 3D it draws with software rendering.", ["WLROOTS", "STACKING", "SOFTWARE FALLBACK"]],
  ["SYNDR", "desktop", "0.22.1.7", "dev", "premier · offered first", "xcy://session/syndr", "The xcyOS compositor, a fork of driftwm: windows keep their own size on a canvas without edges, and the display is a camera over it. In the lab it has drawn the login screen; it has not met a real GPU yet.", ["PREMIER", "RUST", "SMITHAY", "CANVAS"]],
  ["YARRO", "desktop shell", "3.4.3.6", "dev", "premier · syndr's shell", "xcy://shell/yarro", "Bar, launcher, dock, notifications, lock screen and settings, drawn in Rust with no toolkit; a fork of neri. It talks to syndr over its socket, and xbps installs and updates it.", ["PREMIER", "RUST", "LAYER-SHELL", "NO TOOLKIT"]],
  ["XCY-LOGIN", "greeter", "3.4.3.5", "live", "drawn in the lab", "xcy://greeter", "The login screen wherever syndr is installed: a greetd greeter with the yarro pixel face, running inside its own syndr. tuigreet takes over when it cannot show. Without syndr the default is greetd with tuigreet, and Ly or a tty1 login are options.", ["PREMIER", "GREETD", "TUIGREET FALLBACK"]],
  ["NIRI", "desktop", "26.04", "live", "the lab's base install", "xcy://session/niri", "Scrollable tiling: columns on an endless strip, with xwayland-satellite for X11 apps. The lab installs it on btrfs with Limine and UEFI, then clones that machine for every test.", ["MAINSTREAM", "RUST", "SCROLLING"]],
  ["HYPRLAND", "desktop", "0.57.2", "live", "lab matrix · ext4 + grub", "xcy://session/hyprland", "Built on the GCC 14 that stock Void ships, through the OCO patch set. No rebuilt toolchain, no shadowed libc.", ["MAINSTREAM", "C++", "OCO", "AQUAMARINE"]],
  ["MANGO", "desktop", "0.19.10", "live", "lab matrix · xfs + limine", "xcy://session/mango", "A master and a stack with tags, on wlroots 0.20 and scenefx. The third tiling desktop, with the same shell and theme as niri and Hyprland.", ["MAINSTREAM", "WLROOTS", "SCENEFX", "TAGS"]],
  ["XCYOS SHELL", "desktop shell", "quickshell", "dev", "two lab checks open", "xcy://shell", "Bar, launcher, notifications, lock, settings and switcher: a Quickshell front end over xcy shell, a small JSON protocol. The default on niri, Hyprland, mango and labwc; DankMaterialShell 2.1.2, Noctalia 5.7.0 and Caelestia 2.5.0 (Hyprland only) can be chosen instead.", ["QUICKSHELL 0.3.2", "JSON PROTOCOL", "DMS", "NOCTALIA", "CAELESTIA"]],
  ["LIMINE", "boot", "BIOS+UEFI", "live", "both firmwares in the lab", "xcy://boot", "The default boot loader: an entry and a fallback per kernel, the snapshots in the menu, a rescue kernel. GRUB is the other choice in the installer.", ["LIMINE", "GRUB", "SNAPSHOTS MENU"]],
  ["ROLLBACK", "state", "snapper", "live", "15 lab checks", "xcy://rollback", "Snapshots before and after every xcy update, a boot guard that starts the last good snapshot after failed boots, and xcy rollback. An update survives a power cut in the lab.", ["BTRFS", "BOOT GUARD", "XCY ROLLBACK"]],
  ["INSTALLER", "iso", "24 steps", "live", "installs in VirtualBox", "xcy://install", "xcy install --tui: the whole disk, beside another system, or by shrinking a partition. btrfs, ext4 or xfs; LUKS2; Limine or GRUB. It offers the desktops its image carries and installs them offline from the signed repository on that image.", ["TUI", "OFFLINE", "LUKS2", "4 LANGUAGES"]],
  ["HARDENING", "security", "trials", "dev", "hardware checks open", "xcy://secure", "A firewall that starts protected, encrypted DNS, USB guard, AppArmor and Secure Boot with owner keys. Each risky change is a trial that reverts unless kept. xcy gate compiles one policy file to polkit rules.", ["NFTABLES", "APPARMOR", "USBGUARD", "XCY GATE"]],
  ["REAL HARDWARE", "testing", "next", "plan", "nothing has run on it yet", "xcy://hardware", "Everything above is proven in a VM at most. The desktops on real GPUs, NVIDIA runtime power management, fingerprint, FIDO2 and Secure Boot still need a real machine.", ["GPU", "NVIDIA", "FIDO2", "SECURE BOOT"]],
];

export const stackCount = (s: StackState) => STACK.filter((x) => x[3] === s).length;
