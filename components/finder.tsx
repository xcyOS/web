"use client";

import { useRef } from "react";

/** A filter over rows the server wrote: every [data-q] in the same card is a row, its text is what the
    words match, data-k is what the chips choose by; a [data-g] around rows hides when it is empty.
    Rows only get or lose `hidden`, so a list of any length costs React nothing. */
export function Finder({ label, unit, count, chips }: { label: string; unit: string; count: number; chips?: readonly (readonly [key: string, label: string, n: number])[] }) {
  const box = useRef<HTMLDivElement>(null), out = useRef<HTMLSpanElement>(null), rows = useRef<{ el: HTMLElement; text: string }[] | null>(null);
  const run = () => {
    const card = box.current!.parentElement!;
    rows.current ??= Array.from(card.querySelectorAll<HTMLElement>("[data-q]"), (el) => ({ el, text: (el.textContent ?? "").toLowerCase() }));
    const words = box.current!.querySelector("input")!.value.toLowerCase().split(/\s+/).filter(Boolean);
    const kind = box.current!.querySelector<HTMLElement>("[aria-pressed=true]")?.dataset.k;
    let n = 0;
    for (const { el, text } of rows.current) {
      const show = (!kind || el.dataset.k === kind) && words.every((w) => text.includes(w));
      el.hidden = !show;
      if (show) n++;
    }
    for (const g of card.querySelectorAll<HTMLElement>("[data-g]")) {
      g.hidden = !g.querySelector("[data-q]:not([hidden])");
      if (g instanceof HTMLDetailsElement && words.length) g.open = !g.hidden;
    }
    out.current!.textContent = `${n} of ${count} ${unit}`;
  };
  const pick = (b: HTMLButtonElement) => {
    const was = b.getAttribute("aria-pressed") === "true";
    box.current!.querySelectorAll("button").forEach((x) => x.setAttribute("aria-pressed", String(x === b && !was)));
    run();
  };
  return (
    <div className="fnd" ref={box} role="search" aria-label={unit}>
      <input type="search" aria-label={label} placeholder={label} spellCheck={false} autoComplete="off" onInput={run} />
      {chips?.map(([k, name, n]) => <button key={k} type="button" className="chip" data-k={k} aria-pressed="false" onClick={(e) => pick(e.currentTarget)}>{name}<b>{n}</b></button>)}
      <span className="fnd-n" ref={out} aria-live="polite">{count} {unit}</span>
    </div>
  );
}
