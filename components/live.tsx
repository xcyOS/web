"use client";

// Small live readings: each shows what the site was built with, and changes when the repository has moved.
import { useSyncExternalStore } from "react";
import { useLive } from "@/lib/live/client";
import { OPEN, commit } from "@/lib/links";

const never = () => () => {};
/** "3 h ago"; the server and the first client render show the date, so both agree */
export function Ago({ at }: { at: string }) {
  const text = useSyncExternalStore(never, () => since(at), () => at.slice(0, 10));
  return <time dateTime={at} title={at.replace("T", " ").replace(/(:\d\d)(\.\d+)?(Z|\+.*)$/, "$1 UTC")}>{text}</time>;
}
function since(at: string) {
  const s = (Date.now() - Date.parse(at)) / 1000;
  return s < 90 ? "just now" : s < 5400 ? `${Math.round(s / 60)} min ago` : s < 129_600 ? `${Math.round(s / 3600)} h ago` : `${Math.round(s / 86_400)} d ago`;
}

/** the footer line: which commit the pages were built from and where main and testing are now */
export function LiveStamp({ sha }: { sha: string }) {
  const live = useLive();
  const behind = live ? live.commits.findIndex((c) => c.sha === sha) : 0, head = live?.commits[0];
  return (
    <>
      <span className={`led ${live?.fresh ? "live" : "plan"}`} />
      <span>site built from <a href={commit(sha)}>{sha.slice(0, 7)}</a></span>
      {live ? <>{OPEN && head ? <span>main is {behind === 0 ? "the same commit" : <><a href={commit(head.sha)}>{head.sha.slice(0, 7)}</a>, {behind < 0 ? "20+" : behind} ahead</>}</span> : null}<span>testing: {live.testing ? <>{live.testing.packages.length} packages, <Ago at={live.testing.date} /></> : "waits for the first publish"}</span><span>stable: {live.stable ? `${live.stable.packages.length} packages` : "nothing yet"}</span></> : <span>reading the repository…</span>}
    </>
  );
}

/** the newest commits, live */
export function LatestCommits({ initial, count }: { initial: { sha: string; date: string; subject: string }[]; count: number }) {
  const list = (useLive()?.commits ?? initial).filter((c) => c.subject !== "(subject not shown)").slice(0, count);
  return (
    <ol className="cmts">
      {list.map((c) => <li key={c.sha}><a href={commit(c.sha)}>{c.sha.slice(0, 7)}</a><span>{c.subject}</span><Ago at={c.date} /></li>)}
    </ol>
  );
}

/** a number of the testing channel */
export function LivePackages({ built }: { built: number }) {
  return <>{useLive()?.testing?.packages.length ?? built}</>;
}
