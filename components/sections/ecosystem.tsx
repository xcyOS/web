import { AsciiArt } from "../ascii-art";
import { Fx, SectionHead } from "../chrome";

// Sources: the READMEs, NOTICE files and code of github.com/xcyOS/xcywm and github.com/xcyOS/xcyshell
// (versions, licences, features, the runit and xbps integration), and the fork work's own status for
// what is done and what is open. Neither project has booted in the lab yet; the section says so.

const XCYWM = "https://github.com/xcyOS/xcywm";
const XCYSHELL = "https://github.com/xcyOS/xcyshell";

/** 03 / ecosystem: the compositor and the shell xcyOS is building for itself */
export function Ecosystem() {
  return (
    <>
      <SectionHead id="ecosystem" n="03">ecosystem</SectionHead>
      <div className="tune cv">
        <div className="card tn tn-w asc-card fx rv"><Fx />
          <div className="tn-h"><span className="mon-sig">XCYWM + XCYSHELL {"//"} OUR OWN DESKTOP</span><span className="k">in the works · not lab-booted yet</span></div>
          <div className="asc-row">
            <AsciiArt art="canvas" label="xcywm's canvas seen from above: six windows in four groups on a dot grid, and a camera frame that travels between four bookmarks. The frame carries xcyshell's bar and dock." />
            <div>
              <p className="desc">Two forks, growing into one desktop. <b>xcywm</b> is the compositor: windows keep their own size on a canvas without edges, and the display is a camera over it. <b>xcyshell</b> is the shell: bar, launcher, dock, notifications, lock screen and settings, drawn in Rust with no toolkit. Together they are meant to become the default xcyOS desktop; niri, Hyprland, mango and labwc stay as choices.</p>
              <dl className="tel">
                <dt>compositor</dt><dd>xcywm 0.22.1 · <span className="nb">GPL-3.0-or-later</span></dd>
                <dt>shell</dt><dd>xcyshell 3.4.3 · MIT</dd>
                <dt>written in</dt><dd>Rust · about 179,000 and 88,000 lines</dd>
                <dt>today</dt><dd>packaged for xbps and selectable · not the default yet · never booted in the lab</dd>
              </dl>
              <div className="eco-links"><a className="btn" href={XCYWM}>xcyOS/xcywm ↗</a><a className="btn" href={XCYSHELL}>xcyOS/xcyshell ↗</a></div>
            </div>
          </div>
          <p className="hint">illustration · the shell on the camera frame is the plan: today xcyshell still drives niri</p>
        </div>

        <div className="card tn fx rv"><Fx />
          <div className="tn-h"><span className="mon-sig">XCYWM {"//"} INFINITE CANVAS</span><span className="k">fork of driftwm</span></div>
          <ul className="fl">
            <li>an endless 2D canvas: pan, zoom, and a flick that glides until friction stops it</li>
            <li>windows that come close snap together and move, resize and fit as one cluster</li>
            <li>built around trackpad gestures, each with a mouse, keyboard and touchscreen equivalent</li>
            <li>jump to the nearest window in any direction, Alt-Tab, zoom out to see everything</li>
            <li>bookmarks: named places on the canvas the camera jumps straight to</li>
            <li>the background belongs to the canvas: dot grid, GLSL shaders, tiles, gigapixel images</li>
            <li>every monitor is its own camera on the same canvas</li>
            <li>window rules, widgets fixed to the canvas, windows pinned to the screen</li>
            <li>close a window to a placeholder and bring it back in place · session restore</li>
            <li>40+ Wayland protocols · layer shell · screencast · session lock</li>
            <li>scriptable over a Unix socket with <code>xcywm msg</code></li>
          </ul>
          <div className="cfg dim"><span>RUST</span><span>SMITHAY</span><span>3,000+ TESTS</span><span>GPL-3.0-OR-LATER</span></div>
          <div className="eco-links"><a className="btn" href={XCYWM}>github.com/xcyOS/xcywm ↗</a></div>
        </div>

        <div className="card tn fx rv"><Fx />
          <div className="tn-h"><span className="mon-sig">XCYSHELL {"//"} PIXEL SHELL</span><span className="k">fork of neri</span></div>
          <ul className="fl">
            <li>bar, launcher, dock, tray, notifications, OSD, lock screen and its own polkit prompt</li>
            <li>drawn in software through layer-shell: no GPU context, no toolkit, no JavaScript</li>
            <li>a dynamic notch for music, notifications, volume and the clock</li>
            <li>the bar on any edge, or free-hand with every module dragged where you want it</li>
            <li>wallpaper deck: full-screen cards that recolour the desktop while you browse</li>
            <li>undo for the desktop (Super+Z) · a display modes panel (Super+P)</li>
            <li>one palette for the shell, terminals, GTK, Qt, the cursor and the login screen</li>
            <li>desktop widgets, a pixel dock, a screenshot overlay with text recognition</li>
            <li>modules to follow: files, view, play, shot and greet</li>
            <li><code>xcyshell doctor</code>, and the whole setup exported to one file</li>
          </ul>
          <div className="cfg dim"><span>RUST</span><span>LAYER-SHELL</span><span>NO TOOLKIT</span><span>MIT</span></div>
          <div className="eco-links"><a className="btn" href={XCYSHELL}>github.com/xcyOS/xcyshell ↗</a></div>
        </div>

        <div className="card tn fx rv"><Fx />
          <div className="tn-h"><span className="mon-sig">ON VOID {"//"} NATIVE, NO SYSTEMD</span><span className="k">runit first</span></div>
          <dl className="tel">
            <dt>session</dt><dd><code>xcywm-session</code> starts the compositor inside a D-Bus session under runit · systemd units are opt-in</dd>
            <dt>config</dt><dd>a system tier in /etc/xdg/xcywm below the user&apos;s own file</dd>
            <dt>power</dt><dd>xcyshell asks which init runs the machine · on runit it goes through elogind&apos;s loginctl</dd>
            <dt>services</dt><dd>health read from runit · user services under Turnstile</dd>
            <dt>updates</dt><dd>xbps installs and updates both · the shell&apos;s own updater is off</dd>
          </dl>
        </div>

        <div className="card tn fx rv"><Fx />
          <div className="tn-h"><span className="mon-sig">STATUS {"//"} WHERE IT STANDS</span><span className="k">2026-12-10</span></div>
          <ul className="fl st">
            <li className="done">forked with full history, renamed, upstreams credited</li>
            <li className="done">running on runit: session, power, service health, xbps updates</li>
            <li className="done">xbps templates for both, pinned by commit</li>
            <li className="open">xcyshell on xcywm · today it still drives niri</li>
            <li className="open">theme, polkit prompts and system state through <code>xcy</code></li>
            <li className="open">first boot in the VM lab</li>
            <li className="open">the default in the installer and on the ISO</li>
          </ul>
        </div>

        <div className="card tn tn-w fx rv"><Fx />
          <div className="tn-h"><span className="mon-sig">CREDITS {"//"} UPSTREAMS</span><span className="k">every upstream commit keeps its author</span></div>
          <div className="tn-cols">
            <dl className="tel">
              <dt>driftwm</dt><dd><a className="ul" href="https://github.com/malbiruk/driftwm">malbiruk/driftwm</a> by Klim Kostiuk and contributors · the compositor xcywm is forked from · GPL-3.0-or-later</dd>
              <dt>smithay · vxwm · niri</dt><dd>the library driftwm is built on, and the projects it takes ideas from</dd>
            </dl>
            <dl className="tel">
              <dt>neri</dt><dd><a className="ul" href="https://github.com/HamzaAkramv15/neri">HamzaAkramv15/neri</a> by Hamza Akram · the shell xcyshell is forked from · MIT</dd>
              <dt>yami</dt><dd><a className="ul" href="https://github.com/Trendorin/yami">Trendorin/yami</a> by Trendorin and contributors · the shell Neri extends · MIT</dd>
            </dl>
          </div>
          <p className="hint">bugs in the forks belong in the xcyOS repositories, not upstream</p>
        </div>
      </div>
    </>
  );
}
