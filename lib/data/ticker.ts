import { PUBLISHED } from "@/lib/links";
import { built, facts, toolCrates } from "../facts";

/** the live strip under the hero: [key, value] */
export const TICKER: readonly (readonly [string, string])[] = [
  ["xcyOS", "0.1.0 · one tree"], ["desktop", "oxcyde · xcywm 0.1.0"], ["shell", "xcysh · 15.5 MB on disk"], ["login", "xcygreet · greetd"],
  ["kernel", "7.3.10 · bore · thinlto -O3"], ["zen", "-march=znver4 -mtune=znver5"], ["repo", PUBLISHED ? `testing · ${built.testing.packages.length} signed packages` : `${built.testing.packages.length} packages built · first publish next`], ["key", "rsa-4096 · 5a:e3:…:22:38"],
  ["oxcy", `${toolCrates.length} crates · 0 third-party installed`], ["selftest", `${facts.gates.length} gates`], ["rust", `${facts.rustVersion.replace(/\.0$/, "")} · edition 2024`], ["packages", `from ${facts.templates.length} templates`], ["on disk", "2.8 GB installed in the lab"],
  ["boot", "limine · bios + uefi"], ["snapper", "before/after every oxcy update"], ["guard", "snapshot · previous packages · rescue kernel"],
  ["sched", "bore · 1000 hz · sched_ext ready"], ["i/o", "adios on flash · bfq on disks"], ["net", "bbr + cake"], ["zram", "zstd · 50% of ram"],
  ["installer", `${facts.steps.length} screens · offline`], ["disk", "luks2 · btrfs · ext4 · xfs"], ["no 3d", "oxcyde, drawn in software"], ["lab", "24 machines a round · bios + uefi"], ["ci", "local gates · no actions minutes"],
];
