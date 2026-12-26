import { built } from "@/lib/facts";
import { CHANNEL, COMMITS, IMAGE, PUBLISHED, RELEASES, REPO } from "@/lib/links";
import { Fx } from "../fx";

/** the closing card */
export function Cta() {
  return (
    <>
      <section className="cta card fx rv"><Fx />
      <div>
      <div className="k">next signal</div>
      <div className="cta-t">the full xcyOS image</div>
      <p className="desc">{PUBLISHED ? <>The signed repository is live on <a href={CHANNEL("testing")}>testing</a>: {built.testing.packages.length} packages, both kernels and oxcyde, built from this tree.</> : <>The lab builds {built.testing.packages.length} packages from this tree, both kernels and oxcyde among them. Next is their first publish as xcyOS, on the <a href={CHANNEL("testing")}>testing</a> channel.</>} The first small install image is <a href={IMAGE.page}>out as a test</a>. Next: a run on real computers, then the full image, which installs without a network, then oxcyde on real GPUs.{COMMITS ? <> Every step lands in the <a href={COMMITS}>commit log</a>.</> : null}</p>
      </div>
      <div className="cta-a">
      <a className="btn" href={PUBLISHED ? CHANNEL("testing") : RELEASES}>{PUBLISHED ? "testing channel" : "releases"} →</a>
      <a className="btn" href={REPO}>xcyOS →</a>
      {REPO ? null : <a className="btn" href="/download">what is built →</a>}
      </div>
      </section>
    </>
  );
}
