"use client";

import { useEffect, useRef } from "react";
import { startEffects } from "@/lib/effects";

/** Wires the pointer and scroll effects of the page it stands in. The browser keeps a page you left in
    the document, hidden, so the effects look only inside their own <main>. */
export function PageEffects() {
  const at = useRef<HTMLElement>(null);
  useEffect(() => startEffects(at.current!.closest("main")!), []);
  return <i ref={at} hidden />;
}
