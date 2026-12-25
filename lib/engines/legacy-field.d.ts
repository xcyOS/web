/** Starts the 2D glyph field on a canvas; returns the function that stops it. */
export function legacyField(canvas: HTMLCanvasElement, o: { lowp: boolean; rm: boolean; pal: number[]; onResize(fn: () => void): () => void }): () => void;
