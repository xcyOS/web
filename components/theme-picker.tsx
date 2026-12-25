"use client";

import { useEffect, useRef, useState, useSyncExternalStore, type KeyboardEvent } from "react";
import { THEMES, currentTheme, onTheme, serverTheme, setTheme } from "@/lib/theme";

/** The theme listbox in the top bar. The stored theme is applied before first paint by the inline
    boot script; this component only reads it back and lets the visitor pick another. */
export function ThemePicker() {
  const theme = useSyncExternalStore(onTheme, currentTheme, serverTheme);
  const [open, setOpen] = useState(false);
  const [act, setAct] = useState(0);
  const btn = useRef<HTMLButtonElement>(null);
  const list = useRef<HTMLUListElement>(null);

  const show = () => {
    setAct(Math.max(0, THEMES.findIndex((t) => t.name === theme)));
    setOpen(true);
  };
  const close = (refocus: boolean, quiet = false) => {
    setOpen(false);
    if (refocus) btn.current?.focus({ focusVisible: !quiet } as FocusOptions);   // a pointer pick leaves no focus ring
  };
  const move = (i: number) => setAct((i + THEMES.length) % THEMES.length);
  const pick = (t: string) => setTheme(t);

  // the list takes focus as it opens, and the active option is kept in view
  useEffect(() => {
    if (!open) return;
    list.current?.focus();
    const away = (e: PointerEvent) => { if (!(e.target as Element).closest(".thm")) setOpen(false); };
    document.addEventListener("pointerdown", away);
    return () => document.removeEventListener("pointerdown", away);
  }, [open]);
  useEffect(() => {
    if (open) list.current?.children[act]?.scrollIntoView({ block: "nearest" });
  }, [open, act]);

  const onListKey = (e: KeyboardEvent) => {
    if (e.key === "ArrowDown") { e.preventDefault(); move(act + 1); }
    else if (e.key === "ArrowUp") { e.preventDefault(); move(act - 1); }
    else if (e.key === "Home") { e.preventDefault(); move(0); }
    else if (e.key === "End") { e.preventDefault(); move(THEMES.length - 1); }
    else if (e.key === "Enter" || e.key === " ") { e.preventDefault(); pick(THEMES[act].name); close(true); }
    else if (e.key === "Escape") { e.preventDefault(); close(true); }
    else if (e.key === "Tab") close(false);
  };

  return (
    <div className="thm">
      <button
        ref={btn} className="thm-b" id="thm-b" type="button" aria-haspopup="listbox" aria-expanded={open} aria-controls="thm-l"
        onClick={() => (open ? close(true, true) : show())}
        onKeyDown={(e) => { if (e.key === "ArrowDown" || e.key === "ArrowUp") { e.preventDefault(); show(); } }}
      >
        <span className="k2">theme</span> <i className="sw" aria-hidden="true" /><span className="tv" id="thm-n">{theme}</span><i className="car" aria-hidden="true" />
      </button>
      <ul
        ref={list} className="thm-l" id="thm-l" role="listbox" aria-label="theme" tabIndex={-1} hidden={!open}
        aria-activedescendant={open ? `th-${THEMES[act].name}` : undefined} onKeyDown={onListKey}
      >
        {THEMES.map(({ name, note, bg, colours }, k) => (
          <li
            key={name} role="option" id={`th-${name}`} aria-selected={name === theme} className={open && k === act ? "act" : undefined}
            onPointerEnter={() => setAct(k)} onClick={() => { pick(name); close(true, true); }}
          >
            <span className="sws" style={{ background: bg }} aria-hidden="true">{colours.map((c) => <i key={c} style={{ background: c }} />)}</span>{name}<em>{note}</em>
          </li>
        ))}
      </ul>
    </div>
  );
}
