"use client";

import { useEffect, useRef } from "react";
import { startField } from "@/lib/field";

/** The circuit lattice behind the page. The canvas sits in a slot React never looks into: the
    engine hands it to a worker, and replaces it when it has to fall back to another renderer. */
export function Background() {
  const slot = useRef<HTMLDivElement>(null);
  useEffect(() => startField(slot.current!), []);
  return <div ref={slot} className="slot" dangerouslySetInnerHTML={{ __html: '<canvas class="bg" id="bg" aria-hidden="true"></canvas>' }} />;
}
