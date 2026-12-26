// How much of a private repository the site tells. While nobody can open the repository every section stays, but
// each one shows about half: the parts that show what the project is, not how its inside is tested, built and run.
// What is left out is left out of every file a visitor can fetch, not only of the page. Once the repository is open
// (lib/data/names.json) all of it is shown.
import { names } from "./brand.mjs";
import { DOCS } from "../scripts/wiki/docs.mjs";

/** folders and files the explorer and the diffs leave out */
const INNER = [
  // tests, and the tools and notes for working on the code
  /(^|\/)tests?\//, /(^|\/)golden/, /^xcywm\/compositor\/dev\//, /^xcywm\/shell\/tools\//, /^xcywm\/shell\/docs\//, /(^|\/)(AGENTS|CLAUDE)\.md$/, /^\.[^/]+(\/|$)/, /(^|\/)deny\.toml$/,
  // the set of names, and the lab, the gates, publishing, images, and what guards a system
  /^tools\/crates\/oxcy-(qa|ops|iso|gate|secure|net|common)\//, /^tools\/(?!crates\/)/, /^brand\.json$/, /(^|\/)rebrand\.(rs|txt)$/, /^installation\//, /^system\/srcpkgs\/claude-desktop-xcyos\//, /^docs\/xcyos\//, /^docs\/DECISIONS\.md$/,
  // the inside of the compositor and the shell; their outside, the drawing and the apps stay
  /^xcywm\/compositor\/src\/(state|backend|handlers|protocols)(\/|\.rs$)/, /^xcywm\/shell\/shell\/data\//, /^docs\/assets\//,
];
/** documents that are no article meanwhile: how the project is worked on, not how the system is used */
const INNER_DOCS = new Set(["contributing", "xcysh-health", "xcysh-security", "system-tool", "shell-protocol", "kernel-patches", "image-builder", "upstreams", "tree-layout",
  "lab", "shell-quality", "shell-handbook", "shell-design", "compositor-testing", "compositor-nested", "compositor-profiling", "compositor-multi-gpu", "compositor-caveats", "smithay-notes", "config-reference-format"]);
/** the decisions a user of the system would ask about */
const TOLD = new Set([
  ...["001", "003", "005", "006", "007", "008", "009", "010", "015", "018", "023", "024", "026", "030", "032", "033", "039", "040", "042", "052"],
  ...["03", "04", "05", "14", "19", "27", "31", "36", "38", "45", "46", "47", "49", "51", "60", "67", "73", "74", "76", "77", "79", "82", "85", "87", "88", "89", "93"].map((n) => `X${n}`),
].map((n) => `ADR-${n}`).concat(["0002", "0003", "0005", "0007", "0008", "0009", "0010"].map((n) => `Shell ADR-${n}`)));

/** a command, gate, decision or commit message about this is the project's own business while the repository is closed */
const OWN = /rebrand/i;
/** @param {string} text */
export const told = (text) => names.open || !OWN.test(text);

/** the history the site tells begins after this commit of main */
const SINCE = "d25fc67f759e8f6b2ae3e47a3aef8428086519d0";
/** the commits up to `ref` that the site tells of, as git takes them @param {string} ref */
export const since = (ref) => `${SINCE}..${ref}`;
/** a list of commits, newest first, up to where the told history begins @template {{ sha: string }} T @param {T[]} list */
export const recent = (list) => { const at = list.findIndex((c) => c.sha === SINCE); return at < 0 ? list : list.slice(0, at); };

/** how many of the newest commits are told */
export const newest = (/** @type {number} */ all) => (names.open ? all : Math.ceil(all / 2));
/** @param {string} slug */
export const shownDoc = (slug) => names.open || !INNER_DOCS.has(slug);
/** @param {string} id */
export const shownDecision = (id) => names.open || TOLD.has(id);
const innerPaths = new Set(DOCS.filter(([slug]) => INNER_DOCS.has(slug)).map(([, , path]) => path));
/** @param {string} path a path of the repository, under the names the site shows */
export const shownPath = (path) => names.open || (!innerPaths.has(path) && !INNER.some((re) => re.test(path)));
