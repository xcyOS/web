// The generated facts (scripts/facts.mjs), typed. Server side only: the file is 140 KB, and a page
// sends the rows it shows, never the file.
import "server-only";
import raw from "./data/facts.json";
import snapshot from "./data/live.json";
import { mb } from "./size";
import { newest, shownDecision, shownPath } from "./shown.mjs";
import type { Built, Later } from "./live/types";

export type Table = { h: string; head: string[]; rows: string[][] };
export type Commit = { sha: string; date: string; subject: string; body: string; files: number; add: number; del: number; areas: string[] };
export type Command = { s: string; c: string; k: string; w: string; sub: { c: string; k: string; w: string }[] };
type Dir = { k: string; n: number; f: number };
interface Facts {
  sha: string; date: string; history: number; tests: number; testsAll: number; rustVersion: string; adrCount: number;
  tree: { files: number; lines: number; rust: number; rustFiles: number; bytes: number; dirs: (Dir & { kids: Dir[] })[]; largest: { path: string; n: number }[] };
  commits: Commit[]; commands: Command[]; gates: { id: string; area: string; w: string }[];
  crates: { name: string; at: string; n: number; deps: string[]; w: string }[];
  adrs: { id: string; t: string; d: string; l: number }[];
  policy: { g: string; items: { s: string; v: string; w: string }[] }[]; patches: { v: string; p: string; w: string }[]; lock: { k: string; v: string }[];
  sysctl: { k: string; v: string; w: string; g: string }[]; defaults: { p: string; f: string; w: string }[]; services: { n: string; on: string; w: string }[];
  bindings: Table[]; shell: Table[]; config: { s: string; keys: { k: string; d: string; w: string }[] }[]; cli: { c: string; w: string }[];
  steps: { k: string; t: string; kind: string; w: string }[]; matrix: { n: string; fs: string; boot: string; efi: boolean; luks: boolean }[]; lab: Table[];
  owners: { c: string; o: string; w: string; r: string[] }[]; image: { g: string; p: { n: string; w: string; own: boolean }[] }[];
  templates: { n: string; v: string; r: number; l: string; w: string; pin: string; p: string }[]; numbers: Table[]; release: Table[];
}

const all = raw as unknown as Facts;
/** what the pages may show of it; the counts are always those of the whole tree */
export const facts: Facts = {
  ...all, commits: all.commits.slice(0, newest(all.commits.length)), adrs: all.adrs.filter((a) => shownDecision(a.id)),
  tree: { ...all.tree, largest: all.tree.largest.filter((f) => shownPath(f.path)) },
};
/** what the releases held when the site was built, or the last build before anything is published; pages
    replace it with /api/live once it answers */
export const built = snapshot as unknown as Built;

export const later: Later = {
  stable: built.stable && { n: built.stable.packages.length, size: mb(built.stable.packages.reduce((a, p) => a + p.size, 0)), date: built.stable.date }, releases: built.ledger.releases,
};

export const num = (n: number) => n.toLocaleString("en");
export const kilo = (n: number) => `${Math.round(n / 1000)}k`;
export { mb };
export const toolCrates = facts.crates.filter((c) => c.at.startsWith("tools/"));
export const wmCrates = facts.crates.filter((c) => c.at.startsWith("xcywm/"));
export const dirLines = (k: string) => facts.tree.dirs.find((d) => d.k === k)?.n ?? 0;
