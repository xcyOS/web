"use client";

// One reading of /api/live and /api/mirrors for the whole page: whatever shows live data shares the
// request and the answer, and asks again only when a tab that was away comes back later.
import { useSyncExternalStore } from "react";
import type { Live, MirrorStatus } from "./types";

function feed<T>(url: string, fresh: number) {
  let value: T | null = null, at = 0, busy = false;
  const subs = new Set<() => void>();
  const load = () => {
    if (busy || Date.now() - at < fresh || document.hidden) return;
    busy = true;
    fetch(url).then((r) => { if (!r.ok) throw new Error(String(r.status)); return r.json() as Promise<T>; })
      .then((v) => { value = v; at = Date.now(); }, () => { at = Date.now() - fresh + 30_000; })
      .finally(() => { busy = false; subs.forEach((f) => f()); });
  };
  const subscribe = (f: () => void) => {
    if (!subs.size) document.addEventListener("visibilitychange", load);
    subs.add(f);
    // after the first paint: live numbers replace ones that are already right for the last build
    setTimeout(load, 300);
    return () => { subs.delete(f); if (!subs.size) document.removeEventListener("visibilitychange", load); };
  };
  return { use: () => useSyncExternalStore(subscribe, () => value, () => null), again: () => { at = 0; load(); } };
}

const liveFeed = feed<Live>("/api/live", 300_000), mirrorFeed = feed<MirrorStatus>("/api/mirrors", 300_000);
/** the repository now; null until it has answered */
export const useLive = () => liveFeed.use();
export const useMirrors = () => mirrorFeed.use();
