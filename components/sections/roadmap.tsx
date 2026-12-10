import { SectionHead } from "../chrome";
import { PHASE_LABEL, ROADMAP } from "@/lib/data/roadmap";

/** 11 / roadmap: six phases of six sourced steps; a phase's meter is the share of its done steps
    (lib/effects.ts fills the meters when the roadmap scrolls in) */
export function Roadmap() {
  return (
    <>
      <SectionHead id="roadmap" n="11">roadmap</SectionHead>
      <div className="road" id="road">
        {ROADMAP.map(([number, title, state, summary, steps, label]) => {
          const done = steps.filter((s) => s[0]).length;
          return (
            <div key={number} className={`ph ${state} rv`}>
              <div className="ph-h"><span className="ph-n">{number}</span><span className="ph-t">{title}</span><span className="ph-s">{label || PHASE_LABEL[state]}</span><span className="ph-c">{done}/{steps.length} done</span></div>
              <p className="ph-sum">{summary}</p>
              <ol className="ph-l">
                {steps.map(([ok, head, text, source]) => (
                  <li key={head} className={ok ? "ok" : "op"}><span className="ph-g" aria-label={ok ? "done" : "open"}>{ok ? "✓" : "○"}</span><div><b>{head}</b><span className="ph-r">{source}</span><p>{text}</p></div></li>
                ))}
              </ol>
              <div className="meter"><i data-w={Math.round((done / steps.length) * 100)} /></div>
            </div>
          );
        })}
      </div>
    </>
  );
}
