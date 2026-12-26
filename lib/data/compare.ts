import { PUBLISHED, UP } from "@/lib/links";
import { blob, tree } from "@/lib/tree";

// Sources: docs/xcyos/NUMBERS.md (sizes, each with its date) and docs/xcyos/COMPARE.md (the
// other projects, read from their own repositories on 2026-12-22) of xcyOS/oxcy.
// Re-read them before changing a value.

/** [layer, what this tree owns, its folder, what it stands on, upstream] */
export type Layer = readonly [layer: string, ours: string, url: string | undefined, base: string, upstream: string];

export const LAYERS: readonly Layer[] = [
  ["desktop", "compositor, shell, greeter and apps, over one typed protocol", tree("xcywm"), "smithay, grown from driftwm, neri and yami", UP.smithay],
  ["system tool", "oxcy: install, update, verify, roll back", tree("tools"), "Rust's standard library, xbps", UP.void],
  ["kernels", "one recipe, two builds: portable and Zen 4/5", tree("system/srcpkgs/linux-xcyos"), "Linux, the CachyOS patch set, BORE", UP.cachyLinux],
  ["boot guard", "counts failed boots and goes back by itself", tree("tools/crates/oxcy-boot"), "Limine, btrfs, snapper", UP.limine],
  ["delivery", "signed channels, a release ledger, the image builder", tree("release"), "xbps-src and void-mklive", UP.mklive],
  ["everything else", "nothing: Void's own packages, as they come", blob("NOTICE"), "glibc, runit, Mesa, toolchains, thousands of packages", UP.voidPackages],
];

/** [program, what it is, MB on disk], from the signed packages on testing */
export const PROGRAMS: readonly (readonly [string, string, number])[] = [
  ["xcywm", "compositor", 20.1],
  ["xcysh", "bar to settings", 15.5],
  ["xcyfiles", "files", 8.1],
  ["oxcy", "system tool", 6.2],
  ["xcyshot", "screenshots", 5.9],
  ["xcyview", "images", 5.1],
  ["xcywm-agents", "polkit, disks", 4.2],
  ["xcyplay", "video, music", 4.1],
  ["xcygreet", "login", 3.5],
  ["two helpers", "game, updates", 1.7],
];
export const PROGRAMS_TOTAL = "74.4 MB";

/** a lab install, 2026-12-22 */
export const INSTALLED: readonly (readonly [string, string])[] = [
  ["system on disk", "2.8 GB on btrfs, zstd:1"],
  ["/boot", "217 MB, kernels included"],
  ["packages", "662"],
  ["memory in use", "541 MB of 4 GB, idle"],
  ["xcywm", "149 MB PSS, software renderer included"],
  ["xcysh", "21 MB PSS, 4 MB of it its own"],
];

export const COMPARE_HEAD = ["xcyOS", "Omarchy", "Ryoku", "Mainstream OS", "CachyOS"] as const;

/** [question, one answer per project in COMPARE_HEAD's order] */
export const COMPARE: readonly (readonly [string, string, string, string, string, string])[] = [
  ["release", PUBLISHED ? "0.1.0, packages only" : "0.1.0, not published yet", "4.6.1", "2.0", "4.1.2", "26.11"],
  ["base", "Void Linux, glibc", "Arch Linux", "Arch, CachyOS or Void", "Arch Linux", "Arch Linux, rebuilt for newer CPUs"],
  ["init", "runit", "systemd", "the base's: systemd or runit", "systemd", "systemd"],
  ["compositor", "its own", "an upstream one", "a choice of three upstream", "an upstream one", "depends on the desktop"],
  ["shell", "its own, no toolkit", "its own, on a Qt toolkit", "its own, on a Qt toolkit", "grown from another, on a Qt toolkit", "depends on the desktop"],
  ["kernel", "its own two builds", "its own build", "the base's", "its own two builds or Arch's", "its own family; ours start from it"],
  ["system tool", "oxcy, in Rust", "omarchy, mostly shell", "ryoku, in Go", "a settings app over scripts", "separate tools"],
  ["an update", "btrfs snapshot first", "btrfs snapshot first", "btrfs snapshot first", "btrfs snapshot first", "btrfs snapshot first"],
  ["a bad update", "goes back by itself after two failed boots", "pick a snapshot", "goes back by itself after two failed boots", "pick a snapshot", "pick a snapshot"],
  ["made for", "one canvas desktop on a small base", "a full developer workstation", "a rich, themeable desktop", "a first Linux, or games", "speed on a recent CPU, any desktop"],
];
