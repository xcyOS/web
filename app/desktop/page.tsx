import { Finder } from "@/components/finder";
import { Card, Html, Page, Sub } from "@/components/kit";
import { cliList, configList, docTable } from "@/components/lists";
import { DesktopShow } from "@/components/desktop-show";
import { facts } from "@/lib/facts";
import { blob, tree } from "@/lib/tree";
import { metaOf } from "@/lib/meta";

export const metadata = metaOf("/desktop");
const options = facts.config.reduce((a, c) => a + c.keys.length, 0);
const bound = facts.bindings.reduce((a, t) => a + t.rows.length, 0);

export default function Desktop() {
  return (
    <Page path="/desktop" facts={[["workspaces", 0], ["gestures and keys", bound], ["options", options], ["IPC commands", facts.cli.length], ["Wayland protocols", "40+"], ["cameras", <>1 <small>per screen</small></>]]}
      jump={[["sim", "watch it"], ["camera", "the camera"], ["looks", "looks"], ["apps", "apps"], ["bindings", "bindings"], ["options", "options"], ["ipc", "scripting"]]}>
      <Sub id="sim">Watch it work</Sub>
      <DesktopShow tabs={["tour", "launcher", "panels"]}>
        <span className="mon-sig">OXCYDE</span><span className="mon-t">The real shell, filmed</span>
        <span className="mon-d">Every bar, panel and window on this page was drawn by xcysh and the apps themselves, with made-up data. Only the wallpaper, the camera and the cuts belong to the page. Code: <a className="ul" href={tree("xcywm/shell")}>xcywm/shell</a>.</span>
      </DesktopShow>

      <Sub id="camera">Windows stay, the camera moves</Sub>
      <DesktopShow tabs={["canvas"]}>
        <span className="mon-sig">XCYWM</span><span className="mon-t">One canvas, no workspaces</span>
        <span className="mon-d">There is no tiling either: the screen is a camera over an endless plane. A flick pans until friction stops it, <code>Mod</code>+arrow jumps to the nearest window, and <code>Mod+W</code> zooms out to fit everything. Every trackpad gesture has a mouse, keyboard and touch twin.</span>
      </DesktopShow>
      <div className="tune">
        <Card sig="PLACE" k="position is memory">
          <p className="desc">A window has an absolute place on the plane and keeps the size it was given. Nothing rearranges it because something else opened.</p>
          <ul className="fl" style={{ marginTop: 10 }}><li>close a window to a placeholder and reopen it in place</li><li>session restore puts everything back where it was</li><li>a layout per set of monitors, applied when you plug them in</li></ul>
        </Card>
        <Card sig="CLUSTER" k="snap, then move as one">
          <p className="desc">Windows that come close snap edge to edge. From then on they resize together, and <code>Shift</code> moves the whole group.</p>
          <ul className="fl" style={{ marginTop: 10 }}><li>maximize with the neighbours still attached</li><li>jump to the nearest window or cluster in any direction</li><li>widgets can be fixed to the canvas, windows pinned to the screen</li></ul>
        </Card>
      </div>

      <Sub id="looks" note={<a className="ul" href={blob("xcywm/shell/docs/CONFIG.md")}>CONFIG.md</a>}>Three styles, fifteen themes</Sub>
      <DesktopShow tabs={["looks", "widgets"]}>
        <span className="mon-sig">XCYSH</span><span className="mon-t">Dress all of it at once</span>
        <span className="mon-d">The style decides lines, corners and letters: modern, terminal or pixel. The theme decides the colours. The bar, the panels, the widgets, the apps and the login screen follow both, and every theme works in every style.</span>
      </DesktopShow>

      <Sub id="apps" note={<a className="ul" href={tree("xcywm/apps")}>xcywm/apps</a>}>Apps that belong to it</Sub>
      <DesktopShow tabs={["apps"]}>
        <span className="mon-sig">APPS</span><span className="mon-t">Files, pictures, video, screenshots, login</span>
        <span className="mon-d">They share the shell&apos;s drawing library, <a className="ul" href={tree("xcywm/shell/shell/px")}>xcywm-px</a>, so they wear the same style and theme. The login screen is <a className="ul" href={tree("xcywm/login")}>xcygreet</a>.</span>
      </DesktopShow>

      <Sub id="bindings" note={<a className="ul" href={blob("xcywm/compositor/README.md")}>xcywm/compositor/README.md</a>}>Trackpad, mouse, keyboard, touch</Sub>
      <DesktopShow tabs={["keys"]}>
        <span className="mon-sig">KEYS</span><span className="mon-t">What the shortcuts open</span>
        <span className="mon-d">The shell&apos;s own shortcuts can be changed in its settings, under keys. The tables below are the compositor&apos;s: moving, zooming and arranging windows.</span>
      </DesktopShow>
      <div className="tune">
        {facts.bindings.map((t) => <Card key={t.h} sig={t.h.toUpperCase()} k={`${t.rows.length} bindings`} wide={t.rows.some((r) => r.join("").length > 90) || t.rows.length < 3}><Html html={docTable(t, true)} /></Card>)}
      </div>

      <Sub id="options" note={<a className="ul" href={blob("xcywm/compositor/config.reference.toml")}>config.reference.toml</a>}>Every option</Sub>
      <DesktopShow tabs={["settings"]}>
        <span className="mon-sig">SETTINGS</span><span className="mon-t">The same options, with switches</span>
        <span className="mon-d">The settings window covers the shell and most of the compositor. The list below is the compositor&apos;s own file, with every key it knows.</span>
      </DesktopShow>
      <Card>
        <p className="desc" style={{ marginBottom: 14 }}>One TOML file, reloaded as you save it. Yours is <code>~/.config/xcywm/config.toml</code>; what it leaves out comes from the system&apos;s, then from the defaults shown here. Most of it is also in the shell&apos;s settings.</p>
        <Finder label="find an option, e.g. blur or edge" unit="options" count={options} />
        <Html html={configList()} />
      </Card>

      <Sub id="ipc" note={<a className="ul" href={tree("xcywm/ipc")}>xcywm-ipc</a>}>Script it</Sub>
      <DesktopShow tabs={["script"]}>
        <span className="mon-sig">IPC</span><span className="mon-t">The camera takes commands</span>
        <span className="mon-d">These are real commands of <code>xcywm msg</code>. Here they move the picture on this page; in a terminal they move your desktop.</span>
      </DesktopShow>
      <Card>
        <p className="desc" style={{ marginBottom: 14 }}>The shell uses the same typed protocol that <code>xcywm msg</code> gives you. Everything it can ask for, you can.</p>
        <Finder label="filter commands, e.g. window or screenshot" unit="commands" count={facts.cli.length} />
        <Html html={cliList()} />
      </Card>
    </Page>
  );
}
