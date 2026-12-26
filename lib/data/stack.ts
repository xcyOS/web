import { built, facts, toolCrates } from "@/lib/facts";
import { CHANNEL, PUBLISHED } from "@/lib/links";
import { blob, tree } from "@/lib/tree";

/** how far a part has come: a signed package on the testing channel, in the tree (built and tested
    there, not published or not booted on an image yet), or still open */
type StackState = "live" | "dev" | "plan";
/** [name, kind, version, state, note, link, description, tags] */
type StackItem = readonly [string, string, string, StackState, string, string | undefined, string, readonly string[]];

/** what the channel holds, or the recipe in the tree before the first publish */
const version = (name: string) => { const p = PUBLISHED ? built.testing.packages.find((x) => x.name === name) : undefined, t = facts.templates.find((x) => x.n === name)!; return p?.ver ?? `${t.v}_${t.r}`; };

export const STACK_LABEL: Record<StackState, readonly [led: string, label: string]> = {
  live: ["led live", PUBLISHED ? "ON TESTING" : "BUILT"],
  dev: ["led dev", "IN THE TREE"],
  plan: ["led plan", "OPEN"],
};

export const STACK: readonly StackItem[] = [
  ["OXCY", "system tool", version("oxcy"), "live", `${facts.gates.length} gates · ${toolCrates.length} crates`, tree("tools"), "Build, sync, packages, images, install, update, rollback, settings, QA and the VM lab, in one Rust workspace. What an installed system runs is std-only, with zero third-party crates. A failed run leaves an incident with its likely causes; oxcy agent brief hands an AI agent the state of the checkout.", ["RUST", "STD-ONLY", "OFFLINE"]],
  ["LINUX-XCYOS", "kernel", version("linux-xcyos"), "live", "portable x86-64", tree("system/srcpkgs/linux-xcyos"), "Linux 7.3.10 from the CachyOS tree with BORE, the clang DKMS fix and five reviewed patches, built for Void with xbps-src, Clang ThinLTO at -O3. Its own package name, so a Void kernel update never overwrites it.", ["BORE", "THINLTO", "LOCKED"]],
  ["LINUX-XCYOS-ZEN", "kernel", version("linux-xcyos-zen"), "live", "zen 4 + zen 5", tree("system/srcpkgs/linux-xcyos-zen"), "The same kernel with -march=znver4 -mtune=znver5. The installer adds it on a CPU with every Zen 4 flag and makes it the default entry; the portable kernel stays in the menu as the fallback.", ["ZNVER4", "ZNVER5", "AUTO-PICKED"]],
  ["XCYWM", "compositor", version("xcywm"), "live", "oxcyde · the desktop", tree("xcywm/compositor"), "Windows keep their own size on a canvas without edges, and the display is a camera over it. Snapped clusters, bookmarks, damage-only redraw, one-pass blur, night light, VRR. From driftwm, on smithay.", ["RUST", "SMITHAY", "CANVAS"]],
  ["XCYSH", "shell", version("xcywm"), "live", "one process, every surface", tree("xcywm/shell"), "Bar, launcher, dock, notifications, lock, widgets and settings, drawn in whole pixels with no toolkit, in one 15.5 MB program. Talks to xcywm over xcywm-ipc. From neri and yami.", ["RUST", "LAYER-SHELL", "NO TOOLKIT"]],
  ["XCYGREET", "login screen", version("xcywm"), "live", "greetd greeter", tree("xcywm/login"), "The login screen inside its own xcywm. The password goes to greetd only; when it cannot show twice in a row, greetd's text greeter takes the next login.", ["GREETD", "RUNIT", "FALLBACK"]],
  ["OXCYDE APPS", "apps", version("xcywm"), "live", "files · view · play · shot", tree("xcywm/apps"), "A file manager that is also every portal app's file dialog, an image viewer, a player on libmpv and a screenshot tool, all drawn with xcywm-px like the shell. The screenshot tool ships as GPL-3.0-or-later, because it links xcywm-ipc.", ["RUST", "PORTAL", "MIT SOURCES"]],
  ["OXCY-KEYRING", "trust", version("oxcy-keyring"), "live", "rsa-4096 · 5a:e3:…:22:38", tree("system/srcpkgs/oxcy-keyring"), "The repository key's plist and the repository line. repo publish refuses any key this package does not ship.", ["RSA-4096", "XBPS", "ONE KEY"]],
  ["OXCY-DEFAULTS", "defaults", version("oxcy-defaults"), "live", "sysctl · udev · services", tree("system/srcpkgs/oxcy-defaults"), "The system's defaults as one package: sysctl, udev rules, the kernel command line snippets, runit services, the session files and the theme hooks. Drivers and services only for the hardware that is there.", ["RUNIT", "SYSCTL", "UDEV"]],
  ["SIGNED REPO", "delivery", "testing", PUBLISHED ? "live" : "dev", `${built.testing.packages.length} packages · ${built.testing.date.slice(0, 10)}`, CHANNEL("testing"), "Signed xbps packages: testing first, then promoted unchanged to stable and frozen in the ledger. A publish cut off between packages and index resumes from its own signed index.", ["TESTING", PUBLISHED ? "STABLE" : "STABLE NEXT", "LEDGER"]],
  ["ROLLBACK", "state", "snapper", "dev", "boot guard in three lanes", tree("tools/crates/oxcy-boot"), "Snapshots before and after every oxcy update; a boot guard that brings back the last good snapshot, else the packages the update replaced, else the rescue kernel; oxcy rollback.", ["BTRFS", "BOOT GUARD", "LIMINE"]],
  ["INSTALLER", "install", `${facts.steps.length} screens`, "dev", "offline or online", tree("tools/crates/oxcy-install"), "The whole disk, beside another system, or by shrinking a partition; btrfs, ext4 or xfs; LUKS2; Limine or GRUB; the kernel picked from the CPU's flags. The medium is checked before the disk is touched.", ["TUI", "OFFLINE", "LUKS2"]],
  ["IMAGE", "iso", "0.1.0", "plan", "lab images boot · no release yet", tree("installation/mklive"), "oxcy iso build: a pinned void-mklive, the Limine pass, structure checks and a signed offline repository on the full image. A second, small image carries only the installer and downloads the rest. The lab builds, boots and installs both from this tree; their first release is still to come.", ["MKLIVE", "LIMINE", "OFFLINE REPO"]],
  ["HARDENING", "security", "trials", "dev", "off until you turn it on", tree("tools/crates/oxcy-secure"), "A firewall that starts protected, encrypted DNS, USB guard, AppArmor, hardened malloc. Each risky change is a trial that reverts unless kept. oxcy gate compiles one policy file to polkit rules.", ["NFTABLES", "APPARMOR", "USBGUARD"]],
  ["LAB", "test rounds", "24 machines", "dev", "bios + uefi, side by side", blob("docs/xcyos/LAB.md"), "oxcy lab installs the image in throwaway VirtualBox machines and breaks them on purpose: power cuts, a cut network, failed boots, a kernel update and its rollback, every entry of the boot menu, six disk layouts.", ["VIRTUALBOX", "FAULTS", "LOCAL"]],
  ["REAL HARDWARE", "testing", "next", "plan", "the measure-first pass", tree("docs/xcyos"), "Budgets are measured on a real GPU: GPU submissions per frame, idle redraws, wakeups, PSS, resident processes. This tree still needs its first boot on real machines.", ["GPU", "BUDGETS", "MEASURED"]],
];

export const stackCount = (s: StackState) => STACK.filter((x) => x[3] === s).length;
