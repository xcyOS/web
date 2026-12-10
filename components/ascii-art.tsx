"use client";

// An ASCII illustration that moves. The server renders frame 0 as two stacked <pre> layers; from
// then on the frames are written straight into them, a few per second and only while the drawing
// is on screen, so React never renders again and a page scrolled elsewhere does no work for it.
// With reduced motion the first frame simply stays.
import { useEffect, useRef, type CSSProperties } from "react";
import { ARTS, type ArtName } from "@/lib/ascii";
import { RM } from "@/lib/dom";

export function AsciiArt({ art, label }: { art: ArtName; label: string }) {
  const box = useRef<HTMLDivElement>(null), dim = useRef<HTMLPreElement>(null), lit = useRef<HTMLPreElement>(null);
  const a = ARTS[art], first = a.frame(0);
  useEffect(() => {
    if (RM) return;
    let t = 0, timer = 0, was = a.frame(0);
    // each layer is one text node: only a layer whose characters changed is written
    const step = () => {
      const f = a.frame(++t);
      if (f.dim !== was.dim) (dim.current!.firstChild as Text).data = f.dim;
      if (f.lit !== was.lit) (lit.current!.firstChild as Text).data = f.lit;
      was = f;
    };
    const io = new IntersectionObserver(([e]) => {
      clearInterval(timer);
      timer = e.isIntersecting ? window.setInterval(step, 1000 / a.fps) : 0;
    });
    io.observe(box.current!);
    return () => {
      io.disconnect();
      clearInterval(timer);
    };
  }, [a]);
  return (
    <div className="asc" ref={box} role="img" aria-label={label} style={{ "--cols": a.cols } as CSSProperties}>
      <pre className="asc-d" aria-hidden="true" ref={dim}>{first.dim}</pre>
      <pre className="asc-l" aria-hidden="true" ref={lit}>{first.lit}</pre>
    </div>
  );
}
