import { Page, Sub } from "@/components/kit";
import { Compare as Cards } from "@/components/sections/compare";
import full from "@/lib/data/compare-full.json";
import { metaOf } from "@/lib/meta";

export const metadata = metaOf("/compare");

export default function Compare() {
  return (
    <Page path="/compare" facts={[["systems", full.heads.length], ["points compared", full.groups.reduce((n, g) => n + g.rows.length, 0)], ["tables", full.groups.length], ["installed", <>2.8 <small>GB</small></>], ["our programs", <>74.4 <small>MB</small></>], ["read on", "2026-12-22"]]}>
      <Sub id="table">Ours, theirs, and what it weighs</Sub>
      <Cards />
    </Page>
  );
}
