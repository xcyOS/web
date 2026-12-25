import type { FieldMake } from "./types";

/** On the page (worker = false) returns the function that starts the board on a canvas.
    In a worker (worker = true) it installs the message handler and returns nothing. */
export function circuitEngine(scope: typeof globalThis, worker: false): FieldMake;
export function circuitEngine(scope: typeof globalThis, worker: true): void;
