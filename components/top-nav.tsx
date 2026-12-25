"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useLayoutEffect, useRef, type PointerEvent, type ReactNode } from "react";
import { idle } from "@/lib/dom";
import { ICONS } from "@/lib/icons";
import { CHANNEL, COMMITS, OPEN, PUBLISHED, RELEASES } from "@/lib/links";
import { GROUPS, PAGES, type Group } from "@/lib/pages";

/** the last entry of a menu leaves the section pages: the thing itself, not a page about it */
const MORE: Partial<Record<Group, readonly [href: string | undefined, name: string, say: string]>> = {
  get: PUBLISHED ? [CHANNEL("testing"), "the files on GitHub", "The testing channel, exactly as published"] : [RELEASES, "releases on GitHub", "Empty until the first publish"],
  code: [COMMITS, "commits on GitHub", "The history, where it is written"],
  desktop: ["/#desktop", "try it here", "The canvas as a simulation, in this tab"],
  project: [OPEN ? "/wiki/contributing" : undefined, "take part", "How a change lands, and the rules it follows"],
};

export const Icon = ({ of }: { of: string }) => <svg className="ico" viewBox="0 0 11 11" shapeRendering="crispEdges" aria-hidden="true"><path d={ICONS[of]} /></svg>;

function Entry({ href, icon, name, say, here }: { href: string; icon: string; name: string; say: string; here?: boolean }) {
  const inside = <><span className="mn-i"><Icon of={icon} /></span><span className="mn-t"><b>{name}</b><span>{say}</span></span></>;
  return href.startsWith("/") ? <Link href={href} className="mn-a" aria-current={here ? "page" : undefined}>{inside}</Link> : <a href={href} className="mn-a">{inside}</a>;
}

const entries = (group: Group, path: string): ReactNode => {
  const more = MORE[group];
  return (
    <>
      {PAGES.filter((p) => p.group === group).map((p) => <Entry key={p.path} href={p.path} icon={p.path} name={p.name} say={p.say} here={p.path === path} />)}
      {more?.[0] ? <Entry href={more[0]} icon="out" name={more[1]} say={more[2]} /> : null}
    </>
  );
};

/** Fetches every page of the site once this one rests, one at a time (12 KB each on average), so the
    first click on any of them waits for no network. Not for a visitor who saves data or is on a slow line. */
function useWarmPages(path: string) {
  const router = useRouter(), from = useRef(path);
  useEffect(() => {
    const line = (navigator as Navigator & { connection?: { saveData?: boolean; effectiveType?: string } }).connection;
    if (line?.saveData || /2g|3g/.test(line?.effectiveType ?? "")) return;
    const left = ["/", ...PAGES.map((p) => p.path)].filter((p) => p !== from.current);
    let timer = 0;
    const next = () => {
      const to = left.shift();
      if (!to) return;
      idle(() => router.prefetch(to));
      timer = window.setTimeout(next, 60);
    };
    timer = window.setTimeout(next, 1200);
    return () => clearTimeout(timer);
  }, [router]);
}

/** The section menus: native disclosures, one open at a time (they share a name). A mouse opens them by
    resting on them; a click, a tap or Enter does the same, and a pick, a click elsewhere or Escape
    closes. Narrow screens get one menu with every page in it. */
export function TopNav({ stats }: { stats: Record<Group, readonly [number: string, label: string]> }) {
  const path = usePathname(), nav = useRef<HTMLElement>(null), timer = useRef(0), hovered = useRef(0), was = useRef(path);
  const here = PAGES.find((p) => p.path === path) ?? (path.startsWith("/wiki/") ? PAGES.find((p) => p.path === "/wiki") : undefined);
  useWarmPages(path);
  // before the new page paints: from now on a page has an entrance (pages.css)
  useLayoutEffect(() => { if (was.current !== path) document.documentElement.dataset.went = ""; }, [path]);
  useEffect(() => {
    const shut = () => nav.current?.querySelectorAll("details[open]").forEach((d) => d.removeAttribute("open"));
    const away = (e: Event) => { if (!nav.current?.contains(e.target as Node)) shut(); };
    const picked = (e: Event) => { if ((e.target as Element).closest("a")) shut(); };
    const key = (e: KeyboardEvent) => {
      const open = e.key === "Escape" && nav.current?.querySelector("details[open]");
      if (open) { shut(); open.querySelector("summary")!.focus(); }
    };
    const el = nav.current!;
    if (was.current !== path) shut();                          // not on the first run: a menu can be opened before the scripts start
    was.current = path;
    document.addEventListener("pointerdown", away);
    document.addEventListener("keydown", key);
    el.addEventListener("click", picked);
    return () => { clearTimeout(timer.current); document.removeEventListener("pointerdown", away); document.removeEventListener("keydown", key); el.removeEventListener("click", picked); };
  }, [path]);

  // resting on a menu opens it; once one is open the next opens at once, and leaving waits a moment, so
  // a pointer cutting a corner on its way to an entry does not lose the panel
  const enter = (e: PointerEvent<HTMLDetailsElement>) => {
    if (e.pointerType !== "mouse") return;
    const d = e.currentTarget, busy = !!nav.current?.querySelector("details[open]");
    clearTimeout(timer.current);
    nav.current!.toggleAttribute("data-swap", busy);
    if (!d.open) timer.current = window.setTimeout(() => { d.open = true; hovered.current = performance.now(); }, busy ? 25 : 60);
  };
  const leave = (e: PointerEvent<HTMLDetailsElement>) => {
    if (e.pointerType !== "mouse") return;
    const d = e.currentTarget;
    clearTimeout(timer.current);
    timer.current = window.setTimeout(() => { if (!d.contains(document.activeElement) || !d.querySelector(":focus-visible")) d.open = false; }, 220);
  };
  return (
    <nav className="topnav" aria-label="sections" ref={nav}>
      {GROUPS.map(([group, label, title, text]) => (
        <details key={group} name="nav" className="mn" onPointerEnter={enter} onPointerLeave={leave}>
          {/* the click that follows a hover must not close what the hover has just opened */}
          <summary className={`nv${here?.group === group ? " on" : ""}`} onClick={(e) => { clearTimeout(timer.current); if (performance.now() - hovered.current < 1000) e.preventDefault(); }}>{label}</summary>
          <div className="mn-p">
            <div className="mn-h">
              <span className="mn-n">{stats[group][0]}<small>{stats[group][1]}</small></span>
              <b>{title}</b><p>{text}</p>
              <Icon of={PAGES.find((p) => p.group === group)!.path} />
            </div>
            <div className={`mn-g${PAGES.filter((p) => p.group === group).length > 3 ? " two" : ""}`}>{entries(group, path)}</div>
          </div>
        </details>
      ))}
      <details name="nav" className="mm">
        <summary className="nv">menu</summary>
        <div className="mn-p">
          {GROUPS.map(([group, label]) => <section key={group} aria-label={label}><div className="mm-h">{label}<small>{stats[group][0]} {stats[group][1]}</small></div><div className="mn-g">{entries(group, path)}</div></section>)}
        </div>
      </details>
    </nav>
  );
}
