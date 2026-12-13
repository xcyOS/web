/** the windows of the desktop sim: title and terminal body */
export const APPS: readonly { t: string; body: string }[] = [
  { t: "foot · ~", body: "$ xcy session status\nsession   niri\nshell     xcyos (quickshell)\nlocker    hyprlock\nlogin     tty1\n\n$ xcy doctor\n✓ kernel identity   7.3.8\n✓ boot to session   ok\n✓ i/o scheduler     adios\n✓ zram              zstd\n$ █" },
  { t: "launcher · xcy shell", body: "> fire\n  firefox\n  firewall settings\n  files: firmware.md\n\n  ─────────────\n  apps · files · calc\n  settings · windows" },
  { t: "nvim · plan.md", body: "## Done in the lab\n- the lab image builds\n- installs: every desktop\n- boot guard, rollback\n- power-cut tests\n\n## Next\n- two images, booted\n- real hardware\n- palette, logo" },
  { t: "btop", body: "cpu ▁▂▃▅▃▂▁▂▄▆▅▃\nmem ████████░░ 7.9G\nnet ▂▁▁▃▁▂▁▁▅▁\n\nniri        1.1%\nquickshell  0.4%\npipewire    0.4%\nfoot        0.2%" },
  { t: "firefox · os.xcy.cx", body: "┌────────────────┐\n│ xcyOS          │\n│                │\n│ atomic void.   │\n│ zero overhead. │\n└────────────────┘" },
  { t: "mpv · neo", body: "▶ 01:12:44 / 02:01:09\nvulkan · hdr10 · pq\n\n████████████░░░░░░" },
];

export type WmMode = "niri" | "hypr" | "mango" | "labwc";
export const WM_MODES: readonly (readonly [WmMode, string])[] = [["niri", "niri"], ["hypr", "hyprland"], ["mango", "mango"], ["labwc", "labwc"]];
export const WM_TAG: Record<WmMode, string> = { niri: "LIVE · NIRI · SCROLLING COLUMNS", hypr: "LIVE · HYPRLAND · DWINDLE", mango: "LIVE · MANGO · MASTER + STACK", labwc: "LIVE · LABWC · STACKING" };
