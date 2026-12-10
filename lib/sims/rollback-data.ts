/** the snapshot timeline of the rollback sim */
export interface Snap { id: number; tag: string; when: string; what: string; bad?: boolean }
export const SNAPS: readonly Snap[] = [
  { id: 41, tag: "v0.1.0", when: "11-28", what: "install" },
  { id: 52, tag: "pre", when: "12-01", what: "mesa 25.3" },
  { id: 53, tag: "post", when: "12-01", what: "mesa 25.3" },
  { id: 60, tag: "pre", when: "12-04", what: "kernel 7.3.8" },
  { id: 61, tag: "post", when: "12-04", what: "kernel 7.3.8", bad: true },
];
