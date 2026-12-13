import { AsciiArt } from "../ascii-art";
import { Fx, SectionHead } from "../chrome";

// Sources: the READMEs, NOTICE files and code of github.com/xcyOS/syndr, yarro, apps and login
// (licences, features, the runit and xbps integration), the pinned versions in xcyOS/pkgs, and the
// toolchain's own status for what is lab-tested and what is open. Re-check them before changing a claim.

const SYNDR = "https://github.com/xcyOS/syndr";
const YARRO = "https://github.com/xcyOS/yarro";
const APPS = "https://github.com/xcyOS/apps";
const LOGIN = "https://github.com/xcyOS/login";

/** 03 / ecosystem: the desktop xcyOS builds for itself, the one the premier image carries */
export function Ecosystem() {
  return (
    <>
      <SectionHead id="ecosystem" n="03">ecosystem</SectionHead>
      <div className="tune cv">
        <div className="card tn tn-w asc-card fx rv"><Fx />
          <div className="tn-h"><span className="mon-sig">SYNDR + YARRO {"//"} OUR OWN DESKTOP</span><span className="k">the premier image · offered first</span></div>
          <div className="asc-row">
            <AsciiArt art="canvas" label="syndr's canvas seen from above: six windows in four groups on a dot grid, and a camera frame that travels between four bookmarks. The frame carries yarro's bar and dock." />
            <div>
              <p className="desc">Two forks, grown into one desktop. <b>syndr</b> is the compositor: windows keep their own size on a canvas without edges, and the display is a camera over it. <b>yarro</b> is the shell: bar, launcher, dock, notifications, lock screen and settings, drawn in Rust with no toolkit. With the xcy apps and the xcy-login greeter they are the desktop of the premier image and what its installer offers first; niri, Hyprland and mango live on the mainstream image.</p>
              <dl className="tel">
                <dt>compositor</dt><dd>syndr 0.22.1.7 · <span className="nb">GPL-3.0-or-later</span></dd>
                <dt>shell</dt><dd>yarro 3.4.3.6 · MIT</dd>
                <dt>apps · login</dt><dd>xcy-apps 3.4.3.2 · xcy-login 3.4.3.5 · MIT</dd>
                <dt>written in</dt><dd>Rust · about 189,000 and 89,000 lines</dd>
                <dt>today</dt><dd>first in the premier installer · the login screen has drawn in the VirtualBox lab · no real GPU yet</dd>
              </dl>
              <div className="eco-links"><a className="btn" href={SYNDR}>xcyOS/syndr ↗</a><a className="btn" href={YARRO}>xcyOS/yarro ↗</a><a className="btn" href={APPS}>xcyOS/apps ↗</a><a className="btn" href={LOGIN}>xcyOS/login ↗</a></div>
            </div>
          </div>
          <p className="hint">illustration · yarro&apos;s bar and dock stay on the camera frame while the canvas moves under them</p>
        </div>

        <div className="card tn fx rv"><Fx />
          <div className="tn-h"><span className="mon-sig">SYNDR {"//"} INFINITE CANVAS</span><span className="k">fork of driftwm</span></div>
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
            <li>scriptable over a Unix socket with <code>syndr msg</code></li>
          </ul>
          <div className="cfg dim"><span>RUST</span><span>SMITHAY</span><span>3,000+ TESTS</span><span>GPL-3.0-OR-LATER</span></div>
          <div className="eco-links"><a className="btn" href={SYNDR}>github.com/xcyOS/syndr ↗</a></div>
        </div>

        <div className="card tn fx rv"><Fx />
          <div className="tn-h"><span className="mon-sig">YARRO {"//"} PIXEL SHELL</span><span className="k">fork of neri</span></div>
          <ul className="fl">
            <li>bar, launcher, dock, tray, notifications, OSD, lock screen and its own polkit prompt</li>
            <li>drawn in software through layer-shell: no GPU context, no toolkit, no JavaScript</li>
            <li>a dynamic notch for music, notifications, volume and the clock</li>
            <li>the bar on any edge, or free-hand with every module dragged where you want it</li>
            <li>wallpaper deck: full-screen cards that recolour the desktop while you browse</li>
            <li>undo for the desktop (Super+Z) · a display modes panel (Super+P)</li>
            <li>one palette for the shell, terminals, GTK, Qt, the cursor and the login screen</li>
            <li>desktop widgets, a pixel dock, a screenshot overlay with text recognition</li>
            <li>apps in the same pixels: xcy-files, xcy-view, xcy-play and xcy-shot</li>
            <li>talks to syndr over its socket · niri stays a second backend</li>
            <li><code>yarro doctor</code>, and the whole setup exported to one file</li>
          </ul>
          <div className="cfg dim"><span>RUST</span><span>LAYER-SHELL</span><span>NO TOOLKIT</span><span>MIT</span></div>
          <div className="eco-links"><a className="btn" href={YARRO}>github.com/xcyOS/yarro ↗</a></div>
        </div>

        <div className="card tn fx rv"><Fx />
          <div className="tn-h"><span className="mon-sig">ON VOID {"//"} NATIVE, NO SYSTEMD</span><span className="k">runit first</span></div>
          <dl className="tel">
            <dt>session</dt><dd><code>syndr-session</code> starts the compositor inside a D-Bus session under runit · systemd units are opt-in</dd>
            <dt>config</dt><dd>a system tier in /etc/xdg/syndr below the user&apos;s own file</dd>
            <dt>login</dt><dd>greetd starts xcy-login inside its own syndr · tuigreet is the fallback</dd>
            <dt>shell</dt><dd><code>xcy shell</code> picks yarro on syndr · Quickshell can be added</dd>
            <dt>power</dt><dd>yarro asks which init runs the machine · on runit it goes through elogind&apos;s loginctl</dd>
            <dt>services</dt><dd>health read from runit · user services under Turnstile</dd>
            <dt>updates</dt><dd>xbps installs and updates both · the shell&apos;s own updater is off</dd>
          </dl>
        </div>

        <div className="card tn fx rv"><Fx />
          <div className="tn-h"><span className="mon-sig">STATUS {"//"} WHERE IT STANDS</span><span className="k">2026-12-13</span></div>
          <ul className="fl st">
            <li className="done">forked with full history, renamed, upstreams credited</li>
            <li className="done">running on runit: session, power, service health, xbps updates</li>
            <li className="done">xbps templates for syndr, yarro, the apps and the login screen, pinned by commit</li>
            <li className="done">yarro on syndr, over syndr&apos;s socket</li>
            <li className="done">xcy-login as the greeter · it drew in the VirtualBox lab</li>
            <li className="done">first in the installer of the premier image</li>
            <li className="open">the premier image itself, built and booted in the lab</li>
            <li className="open">the first run on a real GPU</li>
          </ul>
        </div>

        <div className="card tn tn-w fx rv"><Fx />
          <div className="tn-h"><span className="mon-sig">CREDITS {"//"} UPSTREAMS</span><span className="k">every upstream commit keeps its author</span></div>
          <div className="tn-cols">
            <dl className="tel">
              <dt>driftwm</dt><dd><a className="ul" href="https://github.com/malbiruk/driftwm">malbiruk/driftwm</a> by Klim Kostiuk and contributors · the compositor syndr is forked from · GPL-3.0-or-later</dd>
              <dt>smithay · vxwm · niri</dt><dd>the library driftwm is built on, and the projects it takes ideas from</dd>
            </dl>
            <dl className="tel">
              <dt>neri</dt><dd><a className="ul" href="https://github.com/HamzaAkramv15/neri">HamzaAkramv15/neri</a> by Hamza Akram · the shell yarro is forked from · MIT</dd>
              <dt>yami</dt><dd><a className="ul" href="https://github.com/Trendorin/yami">Trendorin/yami</a> by Trendorin and contributors · the shell Neri extends · MIT</dd>
            </dl>
          </div>
          <p className="hint">bugs in the forks belong in the xcyOS repositories, not upstream</p>
        </div>
      </div>
    </>
  );
}
