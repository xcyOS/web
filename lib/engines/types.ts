// The public surface of the render engines. Their internals are kept as written (unchecked);
// everything that crosses the worker boundary or is called from the page is typed here.

export type Rgb = [number, number, number];

/** what the board reads from the page: the accent colour (0..1), signal strength, motion and power hints */
export interface FieldLook { acc?: number[]; sig?: number; rm?: boolean; lowp?: boolean }

export type FieldMsg =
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
  start(): void;
  stop(): void;
  lost(): void;
  restore(): void;
}

export interface HeroLetters { m: Record<string, Float32Array>; lc: number; lr: number }
export interface HeroAtlas { w: number; h: number; data: Uint8Array }
export interface HeroSize { t: "size"; w: number; h: number; d: number; fs: number; big: boolean; reveal: boolean; atlas?: HeroAtlas; letters?: HeroLetters }

export type HeroMsg =
  | { t: "init"; canvas: OffscreenCanvas; gly: string; rm: boolean; frame: number; mint: string }
  | HeroSize
  | { t: "ptr"; x: number; y: number }
  | { t: "look"; mint: string }
  | { t: "run"; on: boolean };

export interface HeroOpts {
  gly: string; gl: boolean; rm: boolean; frame: number; mint: string;
  lost(): void;
  scratch?(w: number, h: number): HTMLCanvasElement;
}

export interface HeroApi {
  kind: "gl" | "2d";
  size(m: HeroSize): void;
  ptr(x: number, y: number): void;
  look(mint: string): void;
  run(on: boolean): void;
}

/** what a worker answers */
export type EngineReply = { t: "ok" } | { t: "fail"; why: string } | { t: "lost" };

export type FieldMake = (canvas: HTMLCanvasElement) => FieldApi | null;
export type HeroMake = (canvas: HTMLCanvasElement, o: HeroOpts) => HeroApi | null;
