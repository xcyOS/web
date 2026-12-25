"use client";

import { useEffect, useRef } from "react";
import { startField } from "@/lib/field";

/** The circuit lattice behind the page: a still of its first frame in the theme's colours (made by
    scripts/board.mjs, on screen with the first paint), and the live board that takes over from
    exactly that frame. A sheet of CSS stars lies over it (app/look.css). The canvas sits in a slot React
    never looks into: the engine hands it to a worker, and replaces it when it has to fall back to
    another renderer. */
export function Background() {
  const slot = useRef<HTMLDivElement>(null);
  useEffect(() => startField(slot.current!), []);
  return (
    <>
      <div ref={slot} className="slot" dangerouslySetInnerHTML={{ __html: '<canvas class="bg" id="bg" aria-hidden="true"></canvas>' }} />
      <div className="bg-still" aria-hidden="true" />
      <div className="void" aria-hidden="true" />
    </>
  );
}
