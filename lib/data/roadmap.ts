/* Every step comes from the tree of xcyOS/oxcy: docs/DECISIONS.md, CHANGELOG.md,
   docs/xcyos/LAB.md, docs/xcyos/KERNEL.md, release/README.md and the releases themselves;
   1 = done in the tree or published, 0 = open. The meter of a phase is the share of its done steps,
   and the front page's pipeline bar is the share over all phases. */
import { PUBLISHED } from "@/lib/links";
import { built, facts } from "../facts";

type PhaseState = "done" | "now" | "next";
/** [done, title, text, source] */
type Step = readonly [0 | 1, string, string, string];
/** [number, title, state, summary, steps, label override?] */
type Phase = readonly [string, string, PhaseState, string, readonly Step[], string?];

export const PHASE_LABEL: Record<PhaseState, string> = { done: "complete", now: "in progress", next: "planned" };

export const ROADMAP: readonly Phase[] = [
  ["PHASE 0", "One tree", "done", "Everything in one repository with one history, one version and one owner per concern, before anything ships from it.", [
    [1, "One repository", "The desktop, the system tool, the templates, the image builder and the release pipeline in xcyOS/oxcy; the public copies are written from it.", "ADR-X69 · X70"],
    [1, "One name, spelled by place", "xcyOS in prose, xcyos for paths, kernels and the system id, oxcy for the CLI and the base packages.", "ADR-X94"],
    [1, "One version, one NOTICE", "0.1.0 for every crate of the desktop, one NOTICE that names every part and its origin, one fresh history.", "ADR-X72"],
    [1, "One desktop", "oxcyde only: xcywm, xcysh and xcygreet, drawn in software where 3D does not work. labwc and the classic tools are retired.", "ADR-X78"],
    [1, "Void only, slim", "Every path has one job; foreign-distro leftovers and unused parts are gone, and the owners gate keeps it so.", "docs/structure.md"],
    [1, "Gates green, locally", `fmt, clippy and the tests of both workspaces, and oxcy selftest: ${facts.gates.length} gates side by side. No hosted CI, no Actions minutes.`, "AGENTS.md"],
  ]],
  ["PHASE 1", "Signed delivery", "now", "One way in: signed xbps packages, testing first, then stable, every release frozen in a ledger.", [
    [1, "The key, checked", "oxcy repo key check compares the signing key with the plist oxcy-keyring ships; publish refuses any other.", "ADR-X73"],
    [1, "The keyring owns the repository", "oxcy-keyring ships the key, the repository line and the ledger's address.", "ADR-X73"],
    [1, "Channels and promotion", "testing and stable, release.json per channel, and repo promote: testing's packages onto stable, unchanged.", "ADR-X73"],
    [1, "Every package once", "oxcy repo build reuses what the build ledger recorded and refuses changed inputs under an unchanged revision.", "release/README.md"],
    [PUBLISHED ? 1 : 0, PUBLISHED ? "testing is live" : "The first publish as xcyOS", PUBLISHED ? `${built.testing.packages.length} signed packages of this tree, the index and release.json, both kernels included; last packages ${built.testing.date.slice(0, 10)}.` : `The lab builds all ${built.testing.packages.length} packages, both kernels included; publishing puts them, the index and release.json on testing.`, "release testing"],
    [PUBLISHED ? 1 : 0, "v0.1.0 on stable", "repo promote --release v0.1.0 puts testing's files onto stable, unchanged, and freezes them in the ledger.", "release/README.md"],
  ]],
  ["PHASE 2", "The kernel", "done", "Two kernels from one recipe, every input locked by its SHA-256, the right one picked by the CPU's own flags.", [
    [1, "Two flavors", "linux-xcyos for any x86-64 machine and linux-xcyos-zen, -march=znver4 -mtune=znver5, for Zen 4 and Zen 5.", "ADR-X73"],
    [1, "A committed lock", "upstream.env holds the release tag, the tarball and every patch with its SHA-256; --locked refuses any other bytes.", "ADR-X73"],
    [1, "The installer picks", "Every Zen 4 flag in /proc/cpuinfo adds the Zen kernel as the default entry; the portable one stays as the fallback.", "ADR-X73"],
    [1, "Reviewed patches", "134 patches of another kernel read and given a verdict: 5 taken, 39 deferred, 90 skipped.", "ADR-X49"],
    [1, "7.3.10 with BORE, built", "Both kernels and their headers, built with Clang ThinLTO and packaged.", "release testing"],
    [0, "An AutoFDO profile", "The recipe takes one; none has been recorded on real hardware yet.", "docs/xcyos/KERNEL.md"],
  ]],
  ["PHASE 3", "Install, update, rollback", "done", "An offline installer, snapshotted updates and a way back when a boot never reaches the desktop, driven by a lab that runs its scenarios side by side.", [
    [1, "oxcy install", `${facts.steps.length} screens: three disk strategies, three filesystems, LUKS2, Limine or GRUB, the medium checked before the disk is touched.`, "ADR-X46"],
    [1, "oxcy update", "Detached from the terminal, under a sleep inhibitor, resumable, with snapper snapshots before and after.", "ADR-X60"],
    [1, "A boot guard in three lanes", "The last good snapshot, else the packages the update replaced, else the rescue kernel.", "CHANGELOG.md"],
    [1, "oxcy rollback and track", "A snapshot becomes the system; --to TAG moves the packages to a frozen release from the signed ledger.", "ADR-X73"],
    [1, "A lab that runs side by side", "A base install and 23 scenarios on throwaway VMs, as many at once as free memory holds, power cuts, a cut network and a kernel rollback included.", "ADR-X33 · X48"],
    [1, "Full rounds on the new tree", "The image of this tree through boot QA and every install scenario, on BIOS and UEFI.", "docs/xcyos/LAB.md"],
  ]],
  ["PHASE 4", "oxcyde", "now", "One compositor and one shell grown together, with one owner for every part of the screen and no work while nothing changes.", [
    [1, "One workspace, one version", "Compositor, shell, apps and greeter build from xcywm/ and ship together as 0.1.0.", "ADR-X70 · X72"],
    [1, "Typed IPC", "xcywm-ipc: the requests, replies and events the compositor, xcywm msg and the shell share.", "CHANGELOG.md"],
    [1, "Damage-only, one-pass", "Damage-only redraw, one-pass blur, native night light and wallpaper, output power and VRR.", "README.md"],
    [1, "xcygreet", "The login screen inside its own xcywm, with greetd's text greeter as the fallback.", "ADR-X53"],
    [1, "A screencast curtain", "Viewers of a stream see a frozen, blurred screen while you keep your desktop.", "CHANGELOG.md"],
    [0, "Budgets on a real GPU", "GPU submissions per frame, idle redraws, wakeups, PSS and resident processes, measured on real machines.", "docs/structure.md"],
  ]],
  ["PHASE 5", "The first image, then hardware", "now", "The release image of this tree, booted, installed and measured on real machines, then stable for everyone.", [
    [0, "Two release images", "oxcy iso build: pinned mklive, the Limine pass, a signed offline repository on the full image; the online one downloads instead.", "installation/mklive"],
    [1, "Boot QA on BIOS and UEFI", "The lab image boots on both, all eight entries of its menu in turn, the verdicts read from the serial console.", "docs/xcyos/LAB.md"],
    [0, "Installed on real machines", "AMD, Intel and NVIDIA, the Zen kernel on Zen 4 and Zen 5, the portable one everywhere else.", "docs/xcyos/KERNEL.md"],
    [1, "Hardening, as trials", "Firewall, encrypted DNS, USB guard, AppArmor, hardened malloc: each risky change reverts unless kept.", "tools/crates/oxcy-secure"],
    [0, "Hardware-only checks", "Secure Boot, fingerprint, FIDO2 and 32-bit UEFI can only be proven on real machines.", "docs/DECISIONS.md"],
    [0, "Stable for installs", "Installs follow stable; testing stays the first stop for every change.", "release/README.md"],
  ]],
];

const steps = ROADMAP.flatMap((p) => p[4]);
/** done steps, all steps and the share in percent, over the whole roadmap */
export const PIPELINE = (() => {
  const done = steps.filter((s) => s[0]).length;
  return { done, all: steps.length, pct: Math.round((done / steps.length) * 100) };
})();
