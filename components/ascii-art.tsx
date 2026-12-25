"use client";

// An ASCII illustration that moves. The server renders frame 0 as two stacked layers of rows; from
// then on the frames are written straight into the rows, a few per second and only while the
// drawing is on screen, so React never renders again and a page scrolled elsewhere does no work
// for it. Each row is its own contained box holding one text node, and only a row whose characters
// changed is written, so a frame lays out and paints a line or two, not the drawing.
// With reduced motion the first frame simply stays.
import { useEffect, useRef, type CSSProperties, type RefObject } from "react";
import { artOf, type ArtName } from "@/lib/ascii";
import { RM } from "@/lib/dom";

const rows = (s: string) => s.split("\n");
const Layer = ({ cls, text, at }: { cls: string; text: string; at: RefObject<HTMLPreElement | null> }) => (
  <pre className={cls} aria-hidden="true" ref={at}>{rows(text).map((r, i) => <i key={i}>{r || " "}</i>)}</pre>
);

export function AsciiArt({ art, label, className = "" }: { art: ArtName; label?: string; className?: string }) {
  const box = useRef<HTMLDivElement>(null), dim = useRef<HTMLPreElement>(null), lit = useRef<HTMLPreElement>(null);
  const a = artOf(art), first = a.frame(0);
  useEffect(() => {
    if (RM) return;
    const nodes = (pre: HTMLPreElement) => Array.from(pre.children, (r) => r.firstChild as Text);
    const layers = [{ n: nodes(dim.current!), was: rows(a.frame(0).dim) }, { n: nodes(lit.current!), was: rows(a.frame(0).lit) }];
    let t = 0, timer = 0;
    const step = () => {
      const f = a.frame(++t), now = [rows(f.dim), rows(f.lit)];
      layers.forEach((l, k) => {
        for (let i = 0; i < l.n.length; i++) if (now[k][i] !== l.was[i]) l.n[i].data = now[k][i] || " ";
        l.was = now[k];
      });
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
    <div className={`asc ${className}`} ref={box} {...(label ? { role: "img", "aria-label": label } : { "aria-hidden": true })} style={{ "--cols": a.cols } as CSSProperties}>
      <Layer cls="asc-d" text={first.dim} at={dim} />
      <Layer cls="asc-l" text={first.lit} at={lit} />
    </div>
  );
}
