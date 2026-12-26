import BRAND from "../data/brand.json" with { type: "json" };
import { sentences } from "../names.mjs";

const LINES = [BRAND.system, "", ...sentences(BRAND.tagline)], WIDE = Math.max(16, ...LINES.map((l) => l.length));
/** the front page of this site, as a terminal would draw it */
const PAGE = [`┌${"─".repeat(WIDE + 1)}┐`, ...LINES.map((l) => `│ ${l.padEnd(WIDE)}│`), `└${"─".repeat(WIDE + 1)}┘`].join("\n");

/** the windows of the desktop sim: title and body. Canvas positions are in lib/sims/desktop.ts. */
export const APPS: readonly { t: string; body: string }[] = [
  { t: "kitty · ~", body: "$ oxcy session status\nsession   oxcyde (xcywm)\nshell     xcysh\nlogin     xcygreet\n\n$ oxcy doctor\n✓ kernel     7.3.10-xcyos-zen\n✓ scheduler  bore (1000 hz)\n✓ i/o        adios\n✓ zram       zstd (50%)\n$ █" },
  { t: "launcher · xcysh", body: "> 2+2*3\n  = 8\n> vrr\n  settings › screens › vrr\n> /notes\n  ~/notes/plan.md\n  ─────────────\n  apps · windows · files" },
  { t: "nvim · plan.md", body: "## Done\n- one tree, one version\n- packages built and signed\n- two 7.3.10 kernels\n\n## Next\n- the first publish\n- the first image\n- v0.1.0 on stable\n- real hardware" },
  { t: "btop", body: "cpu ▁▁▂▁▁▁▁▁▂▁▁▁\nmem ███░░░░░░░ 2.1G\nnet ▁▁▁▂▁▁▁▁▁▁\n\nxcywm          0.4%\nxcysh          0.1%\npipewire      0.3%\nkitty         0.1%" },
  { t: "firefox · os.xcy.cx", body: PAGE },
  { t: "xcyplay · neo", body: "▶ 01:12:44 / 02:01:09\nvaapi · hdr10 · pq\n\n████████████░░░░░░" },
];

export type WmMode = "canvas" | "cluster" | "overview";
export const WM_MODES: readonly (readonly [WmMode, string])[] = [["canvas", "canvas"], ["cluster", "cluster"], ["overview", "overview"]];
export const WM_TAG: Record<WmMode, string> = { canvas: "LIVE · XCYWM · CAMERA OVER THE CANVAS", cluster: "LIVE · XCYWM · SNAPPED CLUSTER · MOD+M", overview: "LIVE · XCYWM · ZOOM TO FIT · MOD+W" };
