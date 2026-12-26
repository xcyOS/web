import { Finder } from "@/components/finder";
import { Card, Html, Page, Sub } from "@/components/kit";
import { cliList, configList, docTable } from "@/components/lists";
import { Desktop as Sim } from "@/components/sections/sims";
import { facts } from "@/lib/facts";
import { blob, tree } from "@/lib/tree";
import { metaOf } from "@/lib/meta";

export const metadata = metaOf("/desktop");
const options = facts.config.reduce((a, c) => a + c.keys.length, 0);
const bound = facts.bindings.reduce((a, t) => a + t.rows.length, 0);

/** the canvas from above: windows in clusters, a bookmark, and two cameras over them */
function Camera() {
  const win = (x: number, y: number, w: number, h: number, name: string, cls = "bx") => <g><rect className={cls} x={x} y={y} width={w} height={h} /><text x={x + 8} y={y + 16} className={cls === "bm" ? "hi" : ""}>{name}</text></g>;
  return (
    <svg className="dia" viewBox="0 0 820 330" role="img" aria-label="Windows lie on one plane at their own size. The laptop's camera covers three of them at zoom 1, the monitor's camera is zoomed out over a second cluster, and bookmarks mark places to jump to.">
      <defs><pattern id="dots" width="20" height="20" patternUnits="userSpaceOnUse"><circle cx="1" cy="1" r=".8" fill="var(--dim)" /></pattern></defs>
      <rect width="820" height="330" fill="url(#dots)" />
      {win(60, 70, 130, 90, "editor", "bm")}{win(190, 70, 90, 90, "terminal", "bm")}{win(60, 160, 220, 60, "logs", "bm")}
      {win(480, 60, 110, 70, "browser")}{win(590, 60, 90, 130, "chat")}{win(480, 130, 110, 60, "music")}{win(700, 210, 80, 60, "notes")}
      <rect x="40" y="48" width="280" height="190" className="lm" /><text x="40" y="258" className="mi">camera 1 · zoom 1.0</text>
      <rect x="440" y="36" width="364" height="252" className="ln" /><text x="440" y="308">camera 2 · zoom 0.6</text>
      <path className="lm" d="M320 140C360 120 400 130 440 150" /><text x="340" y="108">a flick pans</text>
      <circle cx="380" cy="270" r="4" fill="rgb(var(--amber-rgb))" /><text x="392" y="274" className="am">bookmark 2</text>
    </svg>
  );
}

export default function Desktop() {
  return (
    <Page path="/desktop" facts={[["workspaces", 0], ["gestures and keys", bound], ["options", options], ["IPC commands", facts.cli.length], ["Wayland protocols", "40+"], ["cameras", <>1 <small>per screen</small></>]]}
      jump={[["sim", "try it"], ["camera", "the camera"], ["bindings", "bindings"], ["options", "options"], ["ipc", "scripting"]]}>
      <Sub id="sim">Watch it, move it, dress it</Sub>
      <Sim />

      <Sub id="camera">Windows stay, the camera moves</Sub>
      <div className="tune">
        <Card wide>
          <Camera />
        </Card>
        <Card sig="PLACE" k="position is memory">
          <p className="desc">A window has an absolute place on the plane and keeps the size it was given. Nothing rearranges it because something else opened.</p>
          <ul className="fl" style={{ marginTop: 10 }}><li>close a window to a placeholder and reopen it in place</li><li>session restore puts everything back where it was</li><li>a layout per set of monitors, applied when you plug them in</li></ul>
        </Card>
        <Card sig="CLUSTER" k="snap, then move as one">
          <p className="desc">Windows that come close snap edge to edge. From then on they resize together, and <code>Shift</code> moves the whole group.</p>
          <ul className="fl" style={{ marginTop: 10 }}><li>maximize with the neighbours still attached</li><li>jump to the nearest window or cluster in any direction</li><li>widgets can be fixed to the canvas, windows pinned to the screen</li></ul>
        </Card>
      </div>

      <Sub id="bindings" note={<a className="ul" href={blob("xcywm/compositor/README.md")}>xcywm/compositor/README.md</a>}>Trackpad, mouse, keyboard, touch</Sub>
      <div className="tune">
        {facts.bindings.map((t) => <Card key={t.h} sig={t.h.toUpperCase()} k={`${t.rows.length} bindings`} wide={t.rows.some((r) => r.join("").length > 90) || t.rows.length < 3}><Html html={docTable(t, true)} /></Card>)}
      </div>

      <Sub id="options" note={<a className="ul" href={blob("xcywm/compositor/config.reference.toml")}>config.reference.toml</a>}>Every option</Sub>
      <Card>
        <p className="desc" style={{ marginBottom: 14 }}>One TOML file, reloaded as you save it. Yours is <code>~/.config/xcywm/config.toml</code>; what it leaves out comes from the system&apos;s, then from the defaults shown here. Most of it is also in the shell&apos;s settings.</p>
        <Finder label="find an option, e.g. blur or edge" unit="options" count={options} />
        <Html html={configList()} />
      </Card>

      <Sub id="ipc" note={<a className="ul" href={tree("xcywm/ipc")}>xcywm-ipc</a>}>Script it</Sub>
      <Card>
        <p className="desc" style={{ marginBottom: 14 }}>The shell uses the same typed protocol that <code>xcywm msg</code> gives you. Everything it can ask for, you can.</p>
        <Finder label="filter commands, e.g. window or screenshot" unit="commands" count={facts.cli.length} />
        <Html html={cliList()} />
      </Card>
    </Page>
  );
}
