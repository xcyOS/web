"use client";

// The desktop in frames: films of the real shell, a canvas to move over, and every style in every theme.
// A film is an animated WebP that starts when it comes into view; until then, when paused and for
// visitors who asked for less motion, its first frame stands there.
import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { Fx } from "./fx";
import { RM, whenVisible } from "@/lib/dom";
import { startDesktop } from "@/lib/sims/desktop";
import { COMMANDS, FRONT, PARTS, STYLES, TABS, THEMES, type Tab } from "@/lib/sims/desktop-data";

const saving = () => RM || !!(navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData;
const loaded = (src: string) => { const i = new Image(); i.src = src; return i.decode(); };

function Film({ name, alt, play }: { name: string; alt: string; play: boolean }) {
  const [src, setSrc] = useState(`/shell/${name}-still.webp`);
  const box = useRef<HTMLImageElement>(null);
  useEffect(() => {
    if (!play) return;
    let gone = false;
    const film = `/shell/${name}.webp`;
    const off = whenVisible(box.current!, () => void loaded(film).then(() => { if (!gone) setSrc(film); }, () => {}));
    return () => { gone = true; off(); setSrc(`/shell/${name}-still.webp`); };
  }, [name, play]);
  // eslint-disable-next-line @next/next/no-img-element -- next/image would take the frames apart
  return <img ref={box} className="wm-film" src={src} alt={alt} width={1280} height={720} loading="lazy" decoding="async" />;
}

const PICKS = [...PARTS.flatMap((p, i) => (p.title ? [[i, p.title] as const] : [])), [-1, "everything · Mod+W"] as const];

function Canvas({ alt, line, picks, play, stop }: { alt: string; line: string; picks: readonly (readonly [number, string])[]; play: boolean; stop: () => void }) {
  const [focus, setFocus] = useState(0);
  const screen = useRef<HTMLDivElement>(null), desk = useRef<HTMLDivElement>(null), plane = useRef<HTMLDivElement>(null), dots = useRef<HTMLDivElement>(null);
  const sim = useRef<ReturnType<typeof startDesktop> | null>(null);
  useEffect(() => {
    const s = startDesktop({ screen: screen.current!, desk: desk.current!, plane: plane.current!, dots: dots.current!, onFocus: setFocus, onTake: stop });
    sim.current = s;
    return () => s.dispose();
  }, [stop]);
  useEffect(() => sim.current?.setAlone(play), [play]);
  const go = (i: number) => { stop(); sim.current?.go(i); };
  return (
    <>
      <div className="wm-screen wm-live" ref={screen} role="img" aria-label={alt}>
        <div className="wm-desk" ref={desk}>
          {/* eslint-disable @next/next/no-img-element -- drawn at their own size */}
          <img src="/shell/part-wall.webp" alt="" draggable={false} />
          <div className="wm-dots" ref={dots} />
          <div className="wm-plane" ref={plane}>
            {PARTS.map((p) => <div key={p.file} className={p.title ? "wm-part wm-win" : "wm-part"} style={{ left: p.x, top: p.y, width: p.w, height: p.h }}><img src={`/shell/${p.file}`} alt="" width={p.w} height={p.h} draggable={false} /></div>)}
          </div>
          <img src="/shell/part-bar.webp" alt="" draggable={false} />
          <img className="wm-dock" src="/shell/part-dock.webp" alt="" draggable={false} />
          {/* eslint-enable @next/next/no-img-element */}
        </div>
      </div>
      <div className="wm-foot">
        <span>{line}</span>
        <div className="wm-pick">
          {picks.map(([i, label]) => <button key={label} type="button" aria-pressed={focus === i} onClick={() => go(i)}>{label}</button>)}
        </div>
      </div>
    </>
  );
}

function Looks({ play, stop }: { play: boolean; stop: () => void }) {
  const [style, setStyle] = useState<string>(STYLES[0]);
  const [theme, setTheme] = useState(0);
  const [shown, setShown] = useState({ src: `/shell/${STYLES[0]}-${THEMES[0][0]}.webp`, alt: "" });
  const box = useRef<HTMLDivElement>(null);
  const name = THEMES[theme][0];
  useEffect(() => {
    let gone = false;
    const src = `/shell/${style}-${name}.webp`;
    // the picture before it stays until the next one is ready
    loaded(src).then(() => { if (!gone) setShown({ src, alt: `The desktop in the ${style} style and the ${name} theme.` }); }, () => {});
    return () => { gone = true; };
  }, [style, name]);
  useEffect(() => {
    if (!play) return;
    let timer = 0;
    const off = whenVisible(box.current!, () => { clearInterval(timer); timer = window.setInterval(() => setTheme((t) => (t + 1) % THEMES.length), 1900); }, () => clearInterval(timer));
    return () => { off(); clearInterval(timer); };
  }, [play]);
  return (
    <>
      <div className="wm-screen" ref={box}>
        {/* eslint-disable-next-line @next/next/no-img-element -- already in its final size and format */}
        <img className="wm-film" src={shown.src} alt={shown.alt} width={1280} height={720} decoding="async" />
      </div>
      <div className="wm-foot">
        <div className="wm-pick" role="group" aria-label="style">{STYLES.map((s) => <button key={s} type="button" aria-pressed={s === style} onClick={() => setStyle(s)}>{s}</button>)}</div>
        <div className="wm-sw" role="group" aria-label="theme">
          {THEMES.map(([n, bg, accent, second], i) => <button key={n} type="button" aria-label={n} title={n} aria-pressed={i === theme} style={{ background: `linear-gradient(135deg,${bg} 38%,${accent} 38% 72%,${second} 72%)` }} onClick={() => { stop(); setTheme(i); }} />)}
        </div>
        <span className="wm-name">{name}</span>
      </div>
    </>
  );
}

export function DesktopShow({ tabs = FRONT, children }: { tabs?: readonly Tab[]; children: ReactNode }) {
  const [tab, setTab] = useState<Tab>(tabs[0]);
  // still until the browser has said what the visitor wants, so a film nobody asked for is never fetched
  const [play, setPlay] = useState(false);
  useEffect(() => { queueMicrotask(() => setPlay(!saving())); }, []);
  const [, tag, line, alt] = TABS.find(([t]) => t === tab)!;
  const stop = useCallback(() => setPlay(false), []);
  return (
    <figure className="monitor rv">
      <div className="mon-frame wm fx">
        <Fx />
        <div className="wm-top"><span className="mon-tag">{tag}</span><button type="button" onClick={() => setPlay(!play)}>{play ? "pause" : "play"}</button></div>
        {tab === "canvas" || tab === "script" ? <Canvas key={tab} alt={alt} line={line} picks={tab === "script" ? COMMANDS : PICKS} play={play} stop={stop} /> : tab === "looks" ? <Looks play={play} stop={stop} /> : (
          <>
            <div className="wm-screen"><Film key={tab} name={tab} alt={alt} play={play} /></div>
            <div className="wm-foot"><span>{line}</span></div>
          </>
        )}
      </div>
      <figcaption className="mon-cap">
        <div className="mon-id">{children}</div>
        {tabs.length > 1 && (
          <div className="mon-ctl">
            {tabs.map((t) => <button key={t} type="button" aria-pressed={t === tab} className={t === tab ? "on" : undefined} onClick={() => { setTab(t); setPlay(!saving()); }}>{t}</button>)}
          </div>
        )}
      </figcaption>
    </figure>
  );
}
