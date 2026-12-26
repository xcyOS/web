import looks from "../data/looks.json" with { type: "json" };
import plane from "../data/plane.json" with { type: "json" };

// The pictures and films in public/shell, these two lists included, come from xcyOS: docs/assets/shell.py --site.

/** the parts of the desktop on its plane: a window has a title, a widget has none */
export const PARTS: readonly { file: string; title: string | null; x: number; y: number; w: number; h: number }[] = plane;
/** name, background, accent, second accent */
export const THEMES = looks as unknown as readonly (readonly [string, string, string, string])[];
export const STYLES = ["modern", "terminal", "pixel"] as const;

/** the same views of the canvas as commands of the compositor: a window's index in PARTS, or -1 for everything */
export const COMMANDS: readonly (readonly [number, string])[] = [
  ...["xcyfiles", "xcyview", "xcyplay"].map((app) => [PARTS.findIndex((p) => p.title === app), `xcywm msg focus ${app}`] as const),
  [-1, "xcywm msg action zoom-to-fit"],
];

export type Tab = "tour" | "canvas" | "launcher" | "panels" | "looks" | "widgets" | "apps" | "keys" | "settings" | "script";
/** what the front page shows; /desktop spreads all of them over its sections */
export const FRONT: readonly Tab[] = ["tour", "canvas", "launcher", "panels", "looks"];
/** button, the line over the screen, the line under it, what a screen reader hears */
export const TABS: readonly (readonly [Tab, string, string, string])[] = [
  ["tour", "FILM · OXCYDE · THIRTEEN SECONDS", "The camera moves, the launcher finds a file, the controls open, and the whole desktop changes its style three times.", "The oxcyde desktop: a bar, a dock and widgets over a dotted wallpaper, the launcher, the control panel, then the same desktop in other styles and themes."],
  ["canvas", "LIVE · XCYWM · CAMERA OVER THE CANVAS", "Drag to move the camera, or pick a window.", "Windows of the file manager, the viewer, the player and the settings on one endless plane."],
  ["launcher", "FILM · XCYSH · LAUNCHER", "One field for apps, sums, settings, files, commands, emoji and the clipboard.", "The launcher answering one question after another: an app, a sum, a setting, a command, an emoji, the clipboard."],
  ["panels", "FILM · XCYSH · PANELS OF THE BAR", "What the bar opens: controls, music, network, the calendar and the machine.", "The panels of the bar opening one after another."],
  ["looks", "LIVE · XCYSH · THREE STYLES, FIFTEEN THEMES", "", "The desktop in the chosen style and theme."],
  ["widgets", "FILM · XCYSH · WIDGETS IN FIVE LOOKS", "Clocks, the week, weather, the moon, notes and load, in five of the looks, one of them light.", "Twelve widgets on the wallpaper, shown in five styles and themes one after another."],
  ["apps", "FILM · THE APPS AND THE LOGIN SCREEN", "xcyfiles in split view, with details and renaming many files; then xcyview, xcyplay, xcyshot and xcygreet.", "The file manager, the picture viewer, the video player, the screenshot editor and the login screen, one after another."],
  ["keys", "FILM · XCYSH · WHAT THE SHORTCUTS OPEN", "Mod+F1 the cheat sheet, Mod+V the clipboard, Mod+P the display modes, Mod+Shift+E the power menu, Mod+Escape the lock.", "The cheat sheet of shortcuts, the clipboard, the display modes, the power menu and the lock screen, one after another."],
  ["settings", "FILM · XCYSH · SETTINGS", "Nine of the pages: colour, style, wallpaper, widgets, bar, shortcuts, dock, compositor and games.", "Nine pages of the settings window, one after another."],
  ["script", "LIVE · XCYWM MSG · CAMERA BY COMMAND", "Run a command and watch the camera answer.", "The same canvas, moved by commands of xcywm msg."],
];
