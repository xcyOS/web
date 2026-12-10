import type { HeroMake } from "./types";

/** On the page (worker = false) returns the function that starts the cube on a canvas.
    In a worker (worker = true) it installs the message handler and returns nothing. */
export function heroEngine(scope: typeof globalThis, worker: false): HeroMake;
export function heroEngine(scope: typeof globalThis, worker: true): void;
