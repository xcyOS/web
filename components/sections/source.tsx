import { readFileSync } from "node:fs";
import { join } from "node:path";
import { SectionHead } from "../chrome";
import { Explorer } from "../explorer";
import type { RepoIndex } from "@/lib/explorer";

/** >_ / source: the explorer over the public xcyOS repositories. Only the header is known at build
    time (read from the index that scripts/snapshot.mjs wrote); the tree itself is fetched by the
    browser when the panel nears the viewport, so the 23 KB index never rides in the HTML. */
export function Source() {
  const { repos } = JSON.parse(readFileSync(join(process.cwd(), "public/explorer/repo.json"), "utf8")) as RepoIndex;
  const label = repos.map((r, i) => (i ? r.name.split("/")[1] : r.name)).join(" · ");
  const hint = repos.map((r) => `${r.name} @ ${r.sha.slice(0, 7)}`).join("\n");
  return (
    <>
      <SectionHead id="source" n=">_">source</SectionHead>
      <Explorer src="/explorer/repo.json" label={label} hint={hint} />
    </>
  );
}
