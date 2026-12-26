"use client";

// The four live simulations. React renders their frames once; everything that moves afterwards is
// written straight to the DOM by the modules in lib/sims, so playing a sim never re-renders React.
import { useEffect, useRef, useState, type ReactNode } from "react";
import { Fx } from "./fx";
import { RM, esc, gap, sleep } from "@/lib/dom";
import { startBoot } from "@/lib/sims/boot";
import { startInstaller } from "@/lib/sims/installer";
import { startDesktop } from "@/lib/sims/desktop";
import { APPS, WM_MODES, type WmMode } from "@/lib/sims/desktop-data";
import { SNAPS } from "@/lib/sims/rollback-data";

type Sim = { play(): void | Promise<void>; dispose(): void };

/** a monitor whose screen is one element a sim writes into, with a replay button */
function Replayable({ start, frame, tag, screen, children }: {
  start: (el: HTMLElement) => Sim; frame: string; tag: string; screen: "term" | "tui"; children: ReactNode;
}) {
  const el = useRef<HTMLPreElement & HTMLDivElement>(null);
  const sim = useRef<Sim | null>(null);
  useEffect(() => {
    const s = start(el.current!);
    sim.current = s;
    return () => s.dispose();
  }, [start]);
  return (
    <figure className="monitor rv">
      <div className={`mon-frame ${frame} fx`}>
        <Fx />
        <span className="mon-tag">{tag}</span>
        {screen === "term" ? <pre className="term" id="bootterm" ref={el} /> : <div className="tui" id="tui" ref={el} />}
      </div>
      <figcaption className="mon-cap">
        <div className="mon-id">{children}</div>
        <div className="mon-ctl"><button onClick={() => void sim.current?.play()}>replay</button></div>
      </figcaption>
    </figure>
  );
}

/** 01 / boot */
export function BootSim({ children }: { children: ReactNode }) {
  return <Replayable start={startBoot} frame="tall" tag="SIM · LIMINE → RUNIT" screen="term">{children}</Replayable>;
}

/** 09 / install */
export function InstallerSim({ children }: { children: ReactNode }) {
  return <Replayable start={startInstaller} frame="tall inst" tag="SIM · OXCY INSTALL --GUIDED" screen="tui">{children}</Replayable>;
}

/** 02 / desktop: the same six windows on xcywm's canvas, three ways */
export function DesktopSim({ children }: { children: ReactNode }) {
  const [mode, setMode] = useState<WmMode>("canvas");
  const frame = useRef<HTMLDivElement>(null), strip = useRef<HTMLDivElement>(null), mini = useRef<HTMLDivElement>(null);
  const tag = useRef<HTMLSpanElement>(null), ws = useRef<HTMLSpanElement>(null), title = useRef<HTMLSpanElement>(null), clock = useRef<HTMLSpanElement>(null);
  const sim = useRef<ReturnType<typeof startDesktop> | null>(null);
  useEffect(() => {
    const s = startDesktop({ frame: frame.current!, strip: strip.current!, mini: mini.current!, tag: tag.current!, ws: ws.current!, title: title.current!, clock: clock.current! });
    sim.current = s;
    return () => s.dispose();
  }, []);
  const pick = (m: WmMode) => { setMode(m); sim.current?.setMode(m); };
  return (
    <figure className="monitor rv">
      <div className="mon-frame fx" id="wm" ref={frame}>
        <Fx />
        <span className="mon-tag" id="wm-tag" ref={tag}>LIVE · XCYWM · CAMERA OVER THE CANVAS</span>
        <div className="wm-bar"><span className="wm-ws" id="wm-ws" ref={ws}><b>◆1</b> 2 3 4</span><span id="wm-title" ref={title}>xcyOS</span><span id="wm-clock" ref={clock}>00:00</span></div>
        <div className="wm-strip" id="wm-strip" ref={strip}>
          {APPS.map((a, i) => (
            <div className="wm-win" key={a.t}>
              <div className="wt"><span>{a.t}</span><span>{i + 1}</span></div>
              <pre dangerouslySetInnerHTML={{ __html: gap(esc(a.body)) }} />
              <i className="wg" aria-hidden="true" />
            </div>
          ))}
        </div>
        <div className="wm-mini" id="wm-mini" ref={mini}>{APPS.map((a) => <i key={a.t}><b /></i>)}</div>
      </div>
      <figcaption className="mon-cap">
        <div className="mon-id">{children}</div>
        <div className="mon-ctl">
          {WM_MODES.map(([m, label]) => <button key={m} data-wm={m} className={m === mode ? "on" : undefined} onClick={() => pick(m)}>{label}</button>)}
        </div>
      </figcaption>
    </figure>
  );
}

/** 04 / rollback: click a snapshot, watch `oxcy rollback` make it the system */
export function RollbackSim({ children }: { children: ReactNode }) {
  const [cur, setCur] = useState(SNAPS.length - 1);
  const [rolled, setRolled] = useState(false);
  const term = useRef<HTMLPreElement>(null);
  const busy = useRef(false);
  const log = (html: string) => { term.current!.innerHTML = gap(html); };

  useEffect(() => {
    log(`<span class=dm># snapper list (root)</span>\n` + SNAPS.map((s) => ` ${String(s.id).padStart(3)} │ ${s.tag.padEnd(6)} │ 2026-${s.when} │ ${s.what}${s.bad ? "  <span class=er>← boot failed</span>" : ""}`).join("\n") + `\n\n<span class=dm>$</span> <span class=c>█</span>`);
  }, []);

  async function go(i: number) {
    if (busy.current || i === cur) return;
    busy.current = true;
    const s = SNAPS[i];
    const steps = [
      `<span class=dm>$</span> sudo oxcy rollback ${s.id}`,
      `  snapshot     #${s.id} (${s.tag}, ${s.what})`,
      `  keep         @ → @.before-rollback-2026-12-20`,
      `  new root     @snapshots/${s.id}/snapshot → @`,
      `  /boot        kernels and the menu rebuilt for #${s.id}`,
      `  boot guard   counts the next boot`,
      `<span class=ok>  ✓ snapshot #${s.id} is the system. reboot to enter it.</span>`,
    ];
    let out = "";
    for (const l of steps) { out += l + "\n"; log(out + `<span class=c>█</span>`); await sleep(RM ? 0 : 260); }
    setCur(i); setRolled(true);
    busy.current = false;
  }

  return (
    <div className="card rb fx rv">
      <Fx />
      <div className="rb-head">
        <span className="k">snapper · @snapshots · oxcy rollback</span>
        <span className="k" id="rb-state">tracking <b>{rolled ? `#${SNAPS[cur].id} ${SNAPS[cur].tag}` : "current"}</b></span>
      </div>
      <div className="rb-line" id="rb-line">
        <div className="axis" />
        {SNAPS.map((s, i) => (
          <button
            key={s.id} className={`snap${i === cur ? " cur" : ""}${s.bad ? " bad" : ""}${i > cur ? " ghost" : ""}`}
            style={{ left: `${6 + i * (88 / (SNAPS.length - 1))}%` }} onClick={() => void go(i)}
          >
            <em>{s.when}</em><i /><span>#{s.id} {s.tag}</span>
          </button>
        ))}
      </div>
      <div className="rb-io">
        <pre className="term small" id="rb-term" ref={term} />
        <div className="rb-side">{children}</div>
      </div>
    </div>
  );
}
