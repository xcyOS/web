/** The decorations every framed surface carries: two corner ticks, the flowing rail, and the two
    pointer lights (a lit edge and a grid sheen, each a small disc on its own layer). Rendered on the
    server; lib/effects.ts only moves them. Must be the first children of an element with class "fx". */
export function Fx() {
  return (
    <>
      <i className="c br" aria-hidden="true" />
      <i className="c tr" aria-hidden="true" />
      <i className="fx-rail" aria-hidden="true" />
      <i className="fx-grid" aria-hidden="true" />
    </>
  );
}
