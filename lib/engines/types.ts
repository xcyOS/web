// The public surface of the render engines. Their internals are kept as written (unchecked);
// everything that crosses the worker boundary or is called from the page is typed here.

/** what the board reads from the page: the six palette colours and the page background (0..1), signal strength, motion and power hints */
export interface FieldLook { pal?: number[]; bg?: number[]; sig?: number; rm?: boolean; lowp?: boolean }

/** the still's cells (public/board/cells-*.gz), four bytes each: glyph, level, block and palette, 0 */
export interface FieldStill { w: number; h: number; data: Uint8Array }

export type FieldMsg =
  | { t: "still"; still: FieldStill | null }
  | ({ t: "init"; canvas: OffscreenCanvas; w: number; h: number; dpr: number; y: number } & FieldLook)
  | { t: "size"; w: number; h: number; dpr: number }
  | { t: "scroll"; y: number }
  | { t: "ptr"; x: number; y: number }
  | { t: "clk"; x: number; y: number }
  | ({ t: "look" } & FieldLook)
  | { t: "park"; on: boolean };

export interface FieldApi {
  resize(w: number, h: number, dpr: number): void;
  scroll(y: number): void;
  pointer(x: number, y: number): void;
  click(x: number, y: number): void;
  look(l: FieldLook): void;
  /** the still to set in motion while the board compiles, null when there is none */
  still(s: FieldStill | null): void;
  start(): void;
  stop(): void;
  lost(): void;
  restore(): void;
}

export interface HeroLetters { m: Record<string, Float32Array>; lc: number; lr: number }
export interface HeroAtlas { w: number; h: number; data: Uint8Array }
export interface HeroSize { t: "size"; w: number; h: number; d: number; fs: number; big: boolean; reveal: boolean; atlas?: HeroAtlas; letters?: HeroLetters }

export type HeroMsg =
  | { t: "init"; canvas: OffscreenCanvas; gly: string; mark: string; hud: string; rm: boolean; frame: number; pal: number[] }
  | HeroSize
  | { t: "ptr"; x: number; y: number }
  | { t: "look"; pal: number[] }
  | { t: "run"; on: boolean };

export interface HeroOpts {
  gly: string; mark: string; hud: string; gl: boolean; rm: boolean; frame: number; pal: number[];
  lost(): void;
  /** the first frame has been drawn */
  live(): void;
  scratch?(w: number, h: number): HTMLCanvasElement;
}

export interface HeroApi {
  kind: "gl" | "2d";
  size(m: HeroSize): void;
  ptr(x: number, y: number): void;
  look(pal: number[]): void;
  run(on: boolean): void;
}

/** what a worker answers */
export type EngineReply = { t: "ok" } | { t: "live" } | { t: "fail"; why: string } | { t: "lost" };

export type FieldMake = (canvas: HTMLCanvasElement, live?: () => void) => FieldApi | null;
export type HeroMake = (canvas: HTMLCanvasElement, o: HeroOpts) => HeroApi | null;
