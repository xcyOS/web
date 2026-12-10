"use client";

import { useEffect } from "react";
import { startEffects } from "@/lib/effects";

/** Wires the pointer and scroll effects once the page has hydrated. Renders nothing. */
export function PageEffects() {
  useEffect(() => startEffects(), []);
  return null;
}
