"use client";

// The live terminal simulations. React renders their frames once; everything that moves afterwards is
// written straight to the DOM by the modules in lib/sims, so playing a sim never re-renders React.
import { useEffect, useRef, useState, type ReactNode } from "react";
import { Fx } from "./fx";
import { RM, gap, sleep } from "@/lib/dom";
import { startBoot } from "@/lib/sims/boot";
import { startInstaller } from "@/lib/sims/installer";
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
