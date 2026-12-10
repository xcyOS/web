// Signal (the CRT glow, scanlines, tear) is always on; a theme only swaps the signal colour,
// which the page, the hero cube and the background all read from the stylesheet.
import { css } from "./dom";

export const THEMES = [
  ["phosphor", "#7fd18b", "p1 green · default"],
  ["signal", "#9fb5a5", "mint"],
  ["amber", "#c2a582", "warm tube"],
  ["ice", "#93bde0", "cold steel"],
  ["cobalt", "#86a8f2", "deep blue"],
  ["cyan", "#7fd6d0", "coolant"],
  ["violet", "#b1a3e6", "ultraviolet"],
  ["rose", "#e0a3b4", "soft alarm"],
  ["ember", "#e69a62", "hot copper"],
  ["mono", "#cfcfcf", "paper white"],
] as const;

export type Theme = (typeof THEMES)[number][0];
export const DEFAULT_THEME: Theme = "phosphor";
export const THEME_KEY = "xcyos.theme";

/** Runs before the first paint (inline, first thing in <body>): the stored theme lands on <html>
    before anything is drawn, so a returning visitor never sees the default colour flash. */
export const THEME_BOOT = `try{var t=localStorage.getItem('${THEME_KEY}')||(localStorage.getItem('xcyos.tone')==='amber'?'amber':'');if(t&&t!=='${DEFAULT_THEME}')document.documentElement.dataset.theme=t}catch(e){}`;

const listeners = new Set<() => void>();

export const currentTheme = (): Theme => (document.documentElement.dataset.theme as Theme) || DEFAULT_THEME;
export const serverTheme = (): Theme => DEFAULT_THEME;

export function setTheme(t: Theme) {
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

/** the signal colour as "r,g,b", read from the stylesheet */
export const mintRGB = () => css("--mint-rgb");
