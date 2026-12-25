"use client";

import { useEffect, useRef } from "react";
import still from "@/lib/data/cube-still.json";
import { startHero } from "@/lib/hero";
import { PUBLISHED } from "@/lib/links";

/** The live part of the hero: the cube's canvas over a still of the cube as text (in a slot React never looks into, because the
    engine hands the canvas to a worker and swaps it when a context is lost), the expand button and
    the readout line the engine takes over once it draws. */
export function HeroStage() {
  const slot = useRef<HTMLDivElement>(null);
  const hud = useRef<HTMLSpanElement>(null);
  const button = useRef<HTMLButtonElement>(null);

  useEffect(() => startHero(slot.current!, hud.current!, button.current!), []);

  return (
    <>
      <div ref={slot} className="slot" dangerouslySetInnerHTML={{ __html: '<canvas id="logo" class="logo-canvas" aria-hidden="true"></canvas>' }} />
      <pre className="cube-still" aria-hidden="true" dangerouslySetInnerHTML={{ __html: still }} />
      <button ref={button} className="hx" id="hero-x" type="button" aria-pressed="false" aria-label="expand hero"><i aria-hidden="true" /></button>
      <div className="logo-hud" aria-hidden="true"><span ref={hud} id="logo-ab">XCY.OS · YAW= 45.0° · GLASS</span><span>xcyOS // 0.1.0{PUBLISHED ? " TESTING" : ""}</span></div>
    </>
  );
}
