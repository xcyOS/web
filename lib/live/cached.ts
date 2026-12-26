import { cacheLife } from "next/cache";
import facts from "@/lib/data/facts.json";
import snapshot from "@/lib/data/live.json";
import { MIRRORS, PROBE } from "@/lib/data/mirrors";
import { SOURCE, names } from "@/lib/brand.mjs";
import { PUBLISHED } from "@/lib/links";
import { DIFF_MAX, tellDiff } from "@/lib/diff.mjs";
import { readCommits, readLive } from "./read.mjs";

/** what the releases and the commit feed say, at most five minutes old; the build's own reading when
    GitHub does not answer */
export async function live() {
  "use cache";
  // before the first publish of a tree nobody can open there is nothing to ask for
  if (!names.open && !PUBLISHED) { cacheLife("max"); return { ...snapshot, testing: null, fresh: false }; }
  try {
    // the channels are open to everybody; the commits of a closed tree are those of the build
    const now = await readLive(names.open ? undefined : snapshot.commits);
    cacheLife({ stale: 120, revalidate: 300, expire: 86_400 });
    return { ...now, fresh: true };
  } catch {
    cacheLife({ stale: 30, revalidate: 60, expire: 3_600 });
    return { ...snapshot, fresh: false };
  }
}

export type Probe = { id: string; ok: boolean; ms: number; code: number; modified: string };

async function probe(id: string, base: string): Promise<Probe> {
  const from = performance.now();
  try {
    const r = await fetch(base + PROBE, { method: "HEAD", redirect: "follow", cache: "no-store", signal: AbortSignal.timeout(7_000), headers: { "user-agent": "mirror-status/1" } });
    const at = Date.parse(r.headers.get("last-modified") ?? "");
    return { id, ok: r.ok, ms: Math.round(performance.now() - from), code: r.status, modified: at ? new Date(at).toISOString() : "" };
  } catch {
    return { id, ok: false, ms: Math.round(performance.now() - from), code: 0, modified: "" };
  }
}

/** every Void mirror asked once for its package index, side by side; shared by all visitors for ten minutes */
export async function mirrors() {
  "use cache";
  cacheLife({ stale: 300, revalidate: 600, expire: 86_400 });
  return { at: new Date().toISOString(), from: process.env.VERCEL_REGION ?? "", probes: await Promise.all(MIRRORS.map(([id, url]) => probe(id, url))) };
}

/** the diff of a commit of main as text; null when the commit is not one of main's. GitHub serves a
    fork's commits under the same address, so only a sha the history or the feed names is looked up. */
export async function commitDiff(sha: string): Promise<{ text: string; cut: boolean } | null> {
  "use cache";
  // public/diffs has what may be read meanwhile
  if (!names.open) { cacheLife("max"); return null; }
  if (!facts.commits.some((c) => c.sha === sha) && !(await readCommits().catch(() => [])).some((c) => c.sha === sha)) {
    cacheLife({ stale: 60, revalidate: 300, expire: 3_600 });
    return null;
  }
  const r = await fetch(`${SOURCE}/commit/${sha}.diff`, { signal: AbortSignal.timeout(15_000) });
  if (!r.ok || !r.body) throw new Error(`diff ${r.status}`);
  let text = "", cut = false;
  const reader = r.body.pipeThrough(new TextDecoderStream()).getReader();
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    text += value;
    if (text.length > DIFF_MAX) { cut = true; await reader.cancel(); break; }
  }
  // a commit never changes, so neither does its diff
  cacheLife("max");
  return { cut, text: tellDiff(text.slice(0, DIFF_MAX)).text };
}
