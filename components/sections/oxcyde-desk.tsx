import Link from "next/link";
import { AsciiArt } from "../ascii-art";
import { Fx } from "../fx";
import { built, facts, num, wmCrates } from "@/lib/facts";
import { PUBLISHED, UP } from "@/lib/links";
import { blob, tree } from "@/lib/tree";

// Sources: xcywm/README.md, xcywm/compositor/README.md, xcywm/shell/README.md, NOTICE and the
// xcywm templates in system/srcpkgs of xcyOS/oxcy, and the testing release for what
// is published. Re-read them before changing a claim.

/** 03 / oxcyde: the one desktop, xcywm with its shell, greeter and apps */
export function OxcydeDesk() {
  return (
    <>
      <div className="tune">
        <div className="card tn tn-w asc-card fx rv"><Fx />
          <div className="tn-h"><span className="mon-sig">OXCYDE {"//"} THE ONLY DESKTOP</span><span className="k">xcywm 0.1.0 · one workspace, one version</span></div>
          <div className="asc-row">
            <AsciiArt art="canvas" label="xcywm's canvas seen from above: six windows in four groups on a dot grid, and a camera frame that travels between four bookmarks. The frame carries the shell's bar and dock." />
            <div>
              <p className="desc">One compositor and one shell, grown together and shipped together. <b>xcywm</b> puts windows on a canvas without edges and makes the display a camera over it. <b>xcysh</b> draws the bar, launcher, dock, notifications, lock screen, widgets and settings in whole pixels, in Rust, with no toolkit, in one 15.5 MB program. They speak one typed IPC, <code>xcywm-ipc</code>, and update with the system, never on their own.</p>
              <dl className="tel">
                <dt>compositor</dt><dd><a className="ul" href={tree("xcywm/compositor")}>xcywm</a> · from driftwm, on smithay · <span className="nb">GPL-3.0-or-later</span></dd>
                <dt>shell</dt><dd><a className="ul" href={tree("xcywm/shell")}>xcysh</a> · from neri and yami · MIT sources, ships as GPL-3.0-or-later</dd>
                <dt>login</dt><dd><a className="ul" href={tree("xcywm/login")}>xcygreet</a> · a greetd greeter with the shell&apos;s face · MIT</dd>
                <dt>apps</dt><dd><a className="ul" href={tree("xcywm/apps")}>files · view · play · shot</a> · MIT sources; xcyshot ships as GPL-3.0-or-later</dd>
                <dt>ipc</dt><dd><a className="ul" href={tree("xcywm/ipc")}>xcywm-ipc</a> · requests, replies and events, one crate</dd>
                <dt>size</dt><dd>{wmCrates.length} crates · {num(wmCrates.reduce((a, c) => a + c.n, 0))} lines of Rust · {num(facts.testsAll - facts.tests)} tests</dd>
                <dt>packages</dt><dd><Link className="ul" href="/download">xcywm {built.testing.packages.find((p) => p.name === "xcywm")!.ver}</Link> and its shell, greeter and apps, {PUBLISHED ? "signed, on testing" : "built, not published yet"}</dd>
              </dl>
              <div className="eco-links"><a className="btn" href={tree("xcywm")}>xcywm/</a><a className="btn" href={tree("system/srcpkgs/xcywm")}>the template</a><a className="btn" href={blob("xcywm/compositor/config.reference.toml")}>every option</a></div>
            </div>
          </div>
          <p className="hint">illustration · the shell&apos;s bar and dock stay on the camera frame while the canvas moves under them</p>
        </div>

        <div className="card tn fx rv"><Fx />
          <div className="tn-h"><span className="mon-sig">XCYWM {"//"} INFINITE CANVAS</span><span className="k">trackpad first</span></div>
          <ul className="fl">
            <li>an endless 2D canvas: pan, zoom, and a flick that glides until friction stops it</li>
            <li>windows that come close snap into a cluster that resizes as one; <code>Shift</code> moves it whole</li>
            <li>every trackpad gesture has a mouse, keyboard and touchscreen equivalent</li>
            <li>jump to the nearest window in any direction, Alt-Tab, zoom to fit everything</li>
            <li>bookmarks: named places the camera jumps to, exported over ext-workspace-v1</li>
            <li>the background belongs to the canvas: dot grid, GLSL shaders, tiles, gigapixel images, a wallpaper</li>
            <li>every monitor is its own camera on the same canvas</li>
            <li>window rules: widgets fixed to the canvas, windows pinned to the screen, blur, opacity</li>
            <li>close a window to a placeholder and bring it back in place · session restore</li>
            <li>damage-only redraw, one-pass blur, native night light, output power, VRR</li>
            <li>it knows a game: fullscreen and VRR by default, its dialogs left alone</li>
            <li>a layout saved for each set of monitors, applied when you plug them in</li>
            <li>a screencast curtain: viewers see a frozen, blurred screen while you keep yours</li>
            <li>40+ Wayland protocols · scriptable with <code>xcywm msg</code></li>
          </ul>
          <div className="cfg dim"><span>RUST</span><span>SMITHAY</span><span>GPL-3.0-OR-LATER</span></div>
          <div className="eco-links"><a className="btn" href={blob("xcywm/compositor/README.md")}>bindings and features</a></div>
        </div>

        <div className="card tn fx rv"><Fx />
          <div className="tn-h"><span className="mon-sig">XCYSH {"//"} PIXEL SHELL</span><span className="k">one process, every surface</span></div>
          <ul className="fl">
            <li>bar, launcher with clipboard history, dock, tray, notifications, OSD, lock screen (PAM)</li>
            <li>its own polkit password window, and a privacy light for mic, camera and screen sharing</li>
            <li>drawn in software through layer-shell: no GPU context, no toolkit, no JavaScript</li>
            <li>redraws only when something changes · fonts memory-mapped</li>
            <li>desktop widgets: clock, calendar, weather, music, graphs, your own scripts</li>
            <li>the bar on any edge, as a strip, a centred panel or a floating pill</li>
            <li>one palette for the shell, kitty, GTK, Qt, the cursor and the login screen</li>
            <li>screens: resolution, refresh, scale, rotation and VRR, reverted in 15 s unless kept</li>
            <li>a launcher that also calculates, finds settings, runs commands and finds files</li>
            <li>every key rebindable · eight interface languages</li>
          </ul>
          <div className="cfg dim"><span>RUST</span><span>LAYER-SHELL</span><span>NO TOOLKIT</span><span>MIT SOURCES</span><span>GPL BINARY</span></div>
          <div className="eco-links"><a className="btn" href={blob("xcywm/shell/README.md")}>the shell&apos;s README</a></div>
        </div>

        <div className="card tn fx rv"><Fx />
          <div className="tn-h"><span className="mon-sig">APPS + LOGIN {"//"} SAME PIXELS</span><span className="k">xcywm-px, one renderer</span></div>
          <dl className="tel">
            <dt>xcygreet</dt><dd>the login screen inside its own xcywm with no bindings and no XWayland; the password goes to greetd only and is wiped right after; if it cannot show twice in a row, greetd&apos;s text greeter takes the next login</dd>
            <dt>xcyfiles</dt><dd>tabs, split view, devices, network shares, trash, undo · the file dialog of every portal app</dd>
            <dt>xcyview</dt><dd>image viewer and quick editor, real pixels when zoomed</dd>
            <dt>xcyplay</dt><dd>video and music through libmpv, hardware decoding, resume</dd>
            <dt>xcyshot</dt><dd>area, window or monitor, markup, OCR and QR codes from a selection</dd>
          </dl>
          <p className="hint">one change to <a className="ul" href={tree("xcywm/shell/shell/px")}>xcywm-px</a> reaches every program at once</p>
        </div>

        <div className="card tn fx rv"><Fx />
          <div className="tn-h"><span className="mon-sig">ON VOID {"//"} NATIVE, NO SYSTEMD</span><span className="k">runit first</span></div>
          <dl className="tel">
            <dt>session</dt><dd>greetd starts xcywm in a D-Bus session under runit · user services under Turnstile</dd>
            <dt>config</dt><dd>/etc/xdg/oxcyde/config.toml from oxcy-defaults, below the user&apos;s own file</dd>
            <dt>power</dt><dd>through elogind&apos;s loginctl · power-profiles-daemon for the profile switch</dd>
            <dt>updates</dt><dd>xbps only · <code>sudo oxcy update</code> · the shell has no updater of its own</dd>
            <dt>without 3D</dt><dd>the session draws in software · a shell that keeps failing stops and says so in <code>oxcy doctor</code></dd>
          </dl>
          <p className="hint">the session files: <a className="ul" href={tree("system/srcpkgs/oxcy-defaults/files/xcywm")}>oxcy-defaults/files/xcywm</a></p>
        </div>

        <div className="card tn tn-w fx rv"><Fx />
          <div className="tn-h"><span className="mon-sig">CREDITS {"//"} UPSTREAMS</span><span className="k">in <a className="ul" href={blob("NOTICE")}>NOTICE</a></span></div>
          <div className="tn-cols">
            <dl className="tel">
              <dt>driftwm</dt><dd><a className="ul" href={UP.driftwm}>malbiruk/driftwm</a> by Klim Kostiuk and contributors · where the compositor starts · GPL-3.0-or-later</dd>
              <dt>smithay</dt><dd><a className="ul" href={UP.smithay}>Smithay/smithay</a> · the compositor library · MIT</dd>
            </dl>
            <dl className="tel">
              <dt>neri</dt><dd><a className="ul" href={UP.neri}>HamzaAkramv15/neri</a> by Hamza Akram · where the shell, apps and greeter start · MIT</dd>
              <dt>yami</dt><dd><a className="ul" href={UP.yami}>Trendorin/yami</a> by Trendorin and contributors · neri&apos;s upstream, its security fixes ported · MIT</dd>
            </dl>
          </div>
          <p className="hint">bugs in oxcyde belong in <a className="ul" href={tree()}>xcyOS</a>, not upstream</p>
        </div>
      </div>
    </>
  );
}
