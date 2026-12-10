import { Fx, SectionHead } from "../chrome";
import { STACK, STACK_LABEL, stackCount } from "@/lib/data/stack";

/** 05 / stack: every part of the system with its version and how far it has been proven */
export function Stack() {
  return (
    <>
      <SectionHead id="stack" n="05">stack</SectionHead>
      <div className="reg-strip">
        <span><b id="n-ship">{stackCount("live")}</b> lab-tested</span><span><i className="d" id="n-dev">{stackCount("dev")}</i> built</span><span><i className="r" id="n-plan">{stackCount("plan")}</i> open</span><span className="grow" /><span>xcy://stack · v0.1 target</span>
      </div>
      <div className="grid cv" id="stackgrid">
        {STACK.map(([name, kind, version, state, note, url, text, tags], i) => (
          <article key={name} className={`card pj rv st-${state} fx`}>
            <Fx />
            <div className="pj-h"><span className="pj-n">{String(i + 1).padStart(2, "0")}</span><span className="pj-t">{name}</span><span className="pk">{kind}</span><span className="pj-ver">{version}</span></div>
            <div className="pj-st"><span className={STACK_LABEL[state][0]} />{STACK_LABEL[state][1]} · {note}</div>
            <div className="pj-url">{url}</div>
            <p className="desc">{text}</p>
            <div className="tags">{tags.map((t) => <span key={t}>{t}</span>)}</div>
          </article>
        ))}
      </div>
    </>
  );
}
