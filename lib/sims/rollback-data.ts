/** the snapshot timeline of the rollback sim */
interface Snap { id: number; tag: string; when: string; what: string; bad?: boolean }
export const SNAPS: readonly Snap[] = [
  { id: 1, tag: "v0.1.0", when: "12-20", what: "install" },
  { id: 12, tag: "pre", when: "12-21", what: "mesa 25.3" },
  { id: 13, tag: "post", when: "12-21", what: "mesa 25.3" },
  { id: 20, tag: "pre", when: "12-23", what: "kernel 7.3.11" },
  { id: 21, tag: "post", when: "12-23", what: "kernel 7.3.11", bad: true },
];
