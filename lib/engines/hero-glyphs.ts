// The hero's glyph atlas order: index 0 is empty. Kept apart from the engine so the page can build
// the atlas without loading the renderer, which normally lives only in the worker.
import BRAND from "../data/brand.json" with { type: "json" };
import { dotted, halves } from "../names.mjs";

/** the mark on the cube's faces: the first and the last letter of the system's own name, front and back, left and right; / top and bottom */
const NAME = halves(BRAND.system)[0];
export const FACE_GLYPHS = `${NAME[0]}${NAME.at(-1)}/`.toUpperCase();
/** what the readout calls the system */
export const HUD_NAME = dotted(BRAND.system);
const GLY = " .·:-=+*%#@▒▓█◆_‾/\\│0123456789ABCDEFxGHILSTUWXY°NOVKZkz";
export const HERO_GLY = [...new Set(GLY + HUD_NAME + FACE_GLYPHS + BRAND.tool)].join("");
