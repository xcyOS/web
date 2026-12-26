import { Card, Html, Page, Sub, esc } from "@/components/kit";
import { Icon } from "@/components/top-nav";
import { CATNAMES, URLS, to } from "@/components/wiki/frame";
import { WikiSeen } from "@/components/wiki/parts";
import { WikiRuntime } from "@/components/wiki/runtime";
import { WikiSearch } from "@/components/wiki/search";
import { metaOf } from "@/lib/meta";
import { SPECIAL, article, articles, entry, inCat, wiki } from "@/lib/wiki";

export const metadata = metaOf("/wiki");
const START = ["xcyos", "getting-started", "architecture", "updates-and-rollback", "keys-and-gestures", "help"];
const FACES: Record<string, string> = { start: "/manifesto", desktop: "/desktop", system: "/oxcy", kernel: "/kernel", packages: "/ships", build: "/verify", decisions: "/git" };
const TASKS: [string, [string, string][]][] = [
  ["set up", [["Install from Void", "getting-started"], ["See what the installer asks", "installer"], ["Learn the keys and gestures", "keys-and-gestures"], ["Set the bar and the dock", "xcysh-config"], ["Pin a window to the canvas", "window-rules"]]],
  ["change", [["Any option of the compositor", "xcywm-config"], ["The background, in GLSL", "shaders"], ["What happens while a game runs", "xcysh-games"], ["Script the desktop", "xcywm-ipc"], ["A kernel setting", "defaults"]]],
  ["fix", [["An update went wrong", "updates-and-rollback"], ["An error message", "known-failures"], ["Find the right log", "playbook"], ["Several GPUs", "compositor-multi-gpu"], ["Report a problem", "help"]]],
  ["build", [["A package or a kernel", "oxcy-manual"], ["The gates a change must pass", "gates"], ["Test it in the lab", "lab"], ["Publish a release", "releases"], ["Where things are in the tree", "tree-layout"]]],
];
const day = (d: string) => new Date(d).toLocaleDateString("en", { day: "numeric", month: "short", timeZone: "UTC" });

export default function WikiHome() {
  const words = articles.reduce((s, a) => s + a.words, 0), linked = [...articles].sort((x, y) => y.in - x.in).slice(0, 8);
  const seen = new Map<string, [string, string, number]>();
  for (const a of articles) for (const [sha, date, subject] of article(a.slug).log) seen.set(sha, [date, subject, (seen.get(sha)?.[2] ?? 0) + 1]);
  const recent = [...seen].sort((x, y) => y[1][0].localeCompare(x[1][0])).slice(0, 6);
  return (
    <Page path="/wiki" facts={[["articles", articles.length], ["words", `${Math.round(words / 1000)}k`], ["links between them", wiki.links], ["decisions", inCat("decisions").length], ["from commit", <code key="c">{wiki.sha.slice(0, 7)}</code>]]}>
      <div className="wk-home"><WikiSearch urls={URLS} cats={CATNAMES} big /><p className="wk-q">try{["rollback", "night light", "disk full", "zoom", "signature"].map((q) => <a key={q} href={`/wiki/search?q=${encodeURIComponent(q)}`}>{q}</a>)}</p></div>
      <WikiSeen urls={URLS} />

      <Sub id="start">Start here</Sub>
      <ol className="wk-start">{START.map((s) => { const e = entry(s)!; return <li key={s}><a href={to(s)}><b>{e.title}</b><span>{e.say}</span></a></li>; })}</ol>

      <Sub id="tasks">What do you want to do?</Sub>
      <Card wide><div className="wk-tasks">{TASKS.map(([h, list]) => <section key={h}><h3>{h}</h3><ul>{list.filter(([, s]) => entry(s)).map(([t, s]) => <li key={t}><a href={to(s)}>{t}</a></li>)}</ul></section>)}</div></Card>

      <Sub id="categories" note={<a className="ul" href={to("all")}>all articles</a>}>By category</Sub>
      <div className="wk-grid">{wiki.cats.map(([id, name, say]) => <div className="card wk-cat" key={id}><Icon of={FACES[id]} /><h3><a href={`/wiki/categories#${id}`}>{name}</a><em>{inCat(id).length}</em></h3><p>{say}</p><ul>{(id === "decisions" ? [...inCat(id)].sort((x, y) => y.in - x.in) : inCat(id)).slice(0, id === "decisions" ? 9 : 5).map((a) => <li key={a.slug}><a href={to(a.slug)}>{a.title}</a></li>)}</ul></div>)}</div>

      <Sub id="now">What moves, and what everything points at</Sub>
      <div className="wk-two">
        <Card sig="recent changes" k={<a href={to("recent")}>all</a>}><Html className="wk-rl" html={`<ul>${recent.map(([sha, [date, subject, n]]) => `<li><time datetime="${date}">${day(date)}</time><a href="/wiki/recent#c-${sha.slice(0, 7)}">${esc(subject)}</a><em>${n}</em></li>`).join("")}</ul>`} /></Card>
        <Card sig="most linked" k={<a href={to("statistics")}>statistics</a>}><Html className="wk-rl" html={`<ul>${linked.map((a) => `<li><a href="${to(a.slug)}">${esc(a.title)}</a><em>${a.in}</em></li>`).join("")}</ul>`} /></Card>
      </div>
      <p className="wk-sp2">{SPECIAL.map(([s, name]) => <a key={s} href={to(s)}>{name.toLowerCase()}</a>)}<a href={to("about-this-wiki")}>about this wiki</a></p>
      <WikiRuntime urls={URLS} />
    </Page>
  );
}
