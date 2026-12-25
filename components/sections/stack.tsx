import { brand } from "@/lib/brand.mjs";
import { Fx } from "../fx";
import { STACK, STACK_LABEL, stackCount } from "@/lib/data/stack";
import { built } from "@/lib/facts";
import { CHANNEL, PUBLISHED } from "@/lib/links";

/** 05 / stack: every part of the system with its version, where it lives, and how far it has come */
export function Stack() {
  return (
    <>
      <div className="reg-strip">
        <span><b>{stackCount("live")}</b> {PUBLISHED ? "on testing" : "built"}</span><span><i className="d">{stackCount("dev")}</i> in the tree</span><span><i className="r">{stackCount("plan")}</i> open</span><span className="grow" /><span><a className="ul" href={CHANNEL("testing")}>{PUBLISHED ? "testing channel" : "how the testing channel works"}</a> · 0.1.0</span>
      </div>
      <div className="grid">
        {STACK.map(([name, kind, version, state, note, url, text, tags], i) => (
          <article key={name} className={`card pj rv st-${state} fx`}>
            <Fx />
            <div className="pj-h"><span className="pj-n">{String(i + 1).padStart(2, "0")}</span><span className="pj-t">{name}</span><span className="pk">{kind}</span><span className="pj-ver">{built.testing.packages.find((p) => p.name === name.toLowerCase())?.ver ?? version}</span></div>
            <div className="pj-st"><span className={STACK_LABEL[state][0]} />{STACK_LABEL[state][1]} · {note}</div>
            {url ? <a className="pj-url" href={url}>{brand(url.replace("https://github.com/", "").replace(/^\/wiki\//, "wiki: "))}</a> : null}
            <p className="desc">{text}</p>
            <div className="tags">{tags.map((t) => <span key={t}>{t}</span>)}</div>
          </article>
        ))}
      </div>
    </>
  );
}
