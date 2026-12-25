// Signal (the CRT glow, scanlines, tear) is always on; a theme sets everything the page is painted
// with, and the cube's and the board's palettes, all read from the stylesheet (app/themes.css).
import themes from "./data/themes.json";
import { css } from "./dom";

export interface Theme { name: string; note: string; bg: string; colours: readonly string[] }
export const THEMES: readonly Theme[] = (themes as unknown as [string, string, Record<string, string>][]).map(([name, note, t]) => ({ name, note, bg: t.bg, colours: [t.sig, t.two, t.ice, t.alert] }));

const DEFAULT_THEME = THEMES[0].name;
const THEME_KEY = "xcyos.theme";

/** Runs before the first paint (inline, first thing in <body>): the stored theme lands on <html>
    before anything is drawn, so a returning visitor never sees the default colour flash. */
export const THEME_BOOT = `try{var t=localStorage.getItem('${THEME_KEY}');if(t&&t!=='${DEFAULT_THEME}')document.documentElement.dataset.theme=t}catch(e){}`;

const listeners = new Set<() => void>();

/** a stored name no theme has any more paints as the default, so it is called by the default's name */
export const currentTheme = (): string => THEMES.find((t) => t.name === document.documentElement.dataset.theme)?.name ?? DEFAULT_THEME;
export const serverTheme = (): string => DEFAULT_THEME;

export function setTheme(t: string) {
  const root = document.documentElement;
  if (t === DEFAULT_THEME) root.removeAttribute("data-theme"); else root.dataset.theme = t;
  try { localStorage.setItem(THEME_KEY, t); } catch {}
  listeners.forEach((f) => f());
}

/** subscribe to theme changes; returns the unsubscribe */
export function onTheme(f: () => void) {
  listeners.add(f);
  return () => { listeners.delete(f); };
}

/** a token that is a list of numbers, such as a palette */
export const themeNumbers = (token: string) => css(token).split(",").map(Number);
