import { PHASE_LABEL, ROADMAP } from "@/lib/data/roadmap";
import { CHANNEL } from "@/lib/links";
import { blob, tree } from "@/lib/tree";

/** where a step's source lives in the tree: ADRs in DECISIONS.md, releases on GitHub, paths as themselves */
function sourceUrl(src: string) {
  if (src.startsWith("ADR")) return blob("docs/DECISIONS.md");
  if (src.startsWith("release ")) return CHANNEL("testing");
  if (src === "README.md") return blob("xcywm/compositor/README.md");
  return /\.[a-z]+$/.test(src) ? blob(src) : tree(src);
}

/** 15 / roadmap: six phases of six sourced steps; a phase's meter is the share of its done steps
    (lib/effects.ts fills the meters when the roadmap scrolls in) */
export function Roadmap() {
  return (
    <>
      <div className="road">
        {ROADMAP.map(([number, title, state, summary, steps, label]) => {
          const done = steps.filter((s) => s[0]).length;
          return (
            <div key={number} className={`ph ${state} rv`}>
              <div className="ph-h"><span className="ph-n">{number}</span><span className="ph-t">{title}</span><span className="ph-s">{label || PHASE_LABEL[state]}</span><span className="ph-c">{done}/{steps.length} done</span></div>
              <p className="ph-sum">{summary}</p>
              <ol className="ph-l">
                {steps.map(([ok, head, text, source]) => (
                  <li key={head} className={ok ? "ok" : "op"}><span className="ph-g" aria-label={ok ? "done" : "open"}>{ok ? "✓" : "○"}</span><div><b>{head}</b><a className="ph-r" href={sourceUrl(source)}>{source}</a><p>{text}</p></div></li>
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
