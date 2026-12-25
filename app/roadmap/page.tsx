import { Page, Sub } from "@/components/kit";
import { Cta } from "@/components/sections/cta";
import { Roadmap as Phases } from "@/components/sections/roadmap";
import { LatestCommits } from "@/components/live";
import { Card } from "@/components/kit";
import { PIPELINE, ROADMAP } from "@/lib/data/roadmap";
import { built } from "@/lib/facts";
import { OPEN } from "@/lib/links";
import { metaOf } from "@/lib/meta";

export const metadata = metaOf("/roadmap");

export default function Roadmap() {
  return (
    <Page path="/roadmap" facts={[["steps done", PIPELINE.done], ["steps in all", PIPELINE.all], ["done", <>{PIPELINE.pct}<small>%</small></>], ["phases complete", ROADMAP.filter((p) => p[2] === "done").length], ["next", "the first image"]]}
      jump={[["next", "next"], ["phases", "phases"], ["lately", "lately"]]}>
      <div id="next" className="near"><Cta /></div>
      <Sub id="phases">Six phases</Sub>
      <Phases />
      <Sub id="lately" note={OPEN ? "live from the repository" : undefined}>What just landed</Sub>
      <Card><LatestCommits initial={built.commits} count={8} /></Card>
    </Page>
  );
}
