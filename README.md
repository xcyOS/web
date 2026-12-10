<div align="center">

# xcyOS · os.xcy.cx

**atomic void. zero overhead.**

The showcase site for xcyOS, a Void Linux distribution with snapshot rollback on every update.

### [→ os.xcy.cx](https://os.xcy.cx/)

[![os.xcy.cx: the hero with the ASCII glass cube of the xcy logo](.github/readme/hero.jpg)](https://os.xcy.cx/)

</div>

## What this is

This repository holds the source of [os.xcy.cx](https://os.xcy.cx/): one static page of plain HTML, CSS and
JavaScript, with no framework and no runtime dependencies. Every visual on the page is a small live
simulation drawn in the browser, written in the design language of [xcy.cx](https://xcy.cx).

xcyOS itself is a lab build. Its ISO builds, installs, updates and rolls back in a VirtualBox lab; nothing
has run on real hardware yet and there is no public release. The site says the same.

## A look around

| | |
| :---: | :---: |
| [![Source explorer](.github/readme/explorer.jpg)](https://os.xcy.cx/#source) | [![Boot simulation](.github/readme/boot.jpg)](https://os.xcy.cx/#boot) |
| **Source explorer.** The repository tree, line counts and file previews, loaded on demand. | **Boot.** Limine, then runit stage 1 and 2, down to the login on tty1. |
| [![Desktop simulation](.github/readme/desktop.jpg)](https://os.xcy.cx/#desktop) | [![Installer simulation](.github/readme/installer.jpg)](https://os.xcy.cx/#install) |
| **Desktops.** niri, Hyprland, mango and labwc laying out the same windows. | **Installer.** The steps of `xcy install --tui`, replayed. |

[![The stack: twelve cards from the toolchain to real hardware](.github/readme/stack.jpg)](https://os.xcy.cx/#stack)

## What is on the page

| Section | What it shows |
| --- | --- |
| [hero](https://os.xcy.cx/) | The xcy logo as a rotating ASCII glass cube, with an expanded view |
| [source](https://os.xcy.cx/#source) | A file explorer over the two public xcyOS repositories, [xcyOS-infra](https://github.com/xcycx/xcyOS-infra) and [xcyOS-pkgs](https://github.com/xcycx/xcyOS-pkgs): tree, filter, previews |
| manifesto | Six cards on rollback, sessions, upstream, kernel, the `xcy` toolchain and trust |
| [boot](https://os.xcy.cx/#boot) | The boot path as a replayable log |
| [desktop](https://os.xcy.cx/#desktop) | Four Wayland desktops, switchable, each with its own layout logic |
| [rollback](https://os.xcy.cx/#rollback) | A snapshot timeline; click a snapshot to roll back to it |
| [stack](https://os.xcy.cx/#stack) | Twelve components, each marked lab-tested, built or open |
| tuning | Kernel build gate, CPU, memory, I/O and network defaults |
| ships | Every package of the niri install set, grouped |
| [install](https://os.xcy.cx/#install) | The installer's text interface |
| [verify](https://os.xcy.cx/#verify) | How an image and a running machine are checked |
| xcy | The Rust toolchain behind the system and its commands |
| [lineage](https://os.xcy.cx/#lineage) | Where the ideas came from: Ryoku, Odyssey, Void spins |
| [roadmap](https://os.xcy.cx/#roadmap) | Six phases with six sourced steps each; it also drives the progress bar in the brief |
| [faq](https://os.xcy.cx/#faq) | Ten questions |

Ten colour themes are built in (phosphor is the default) and the choice is remembered in the browser.

## How it is built

- **No framework.** `index.html`, `styles.css` and `main.js`. The only development dependency is
  [esbuild](https://esbuild.github.io/), used for minifying.
- **Small.** The page ships about 10 KB of HTML, 10 KB of CSS and 48 KB of JavaScript (gzip), plus two
  variable fonts.
- **GPU first.** The cube and the circuit background render with WebGL2 on an `OffscreenCanvas` inside
  workers, so the main thread stays idle. Without workers or WebGL2 the page falls back to main-thread GL and
  then to 2D canvas.
- **Calm at rest.** Hover and expand effects use transforms only, off-screen animations are paused, and
  `prefers-reduced-motion` gets a still page.
- **Accessible.** Labelled controls, high-contrast text, and zero violations in axe at desktop and phone
  widths.
- **Locked down.** A strict Content-Security-Policy (`default-src 'none'`), HSTS and the usual security
  headers ship from `vercel.json`. The build fails if the one inline script no longer matches its hash in
  the policy.
- **Cache friendly.** `npm run build` writes content-hashed files to `dist/assets/`, cached for a year.

## Files

| Path | Purpose |
| --- | --- |
| `index.html` | The page |
| `styles.css` | Tokens, themes and layout (Geist and Geist Mono) |
| `main.js` | The simulations, the explorer and both render engines |
| `build.mjs` | `npm run build`: minify, hash, rewrite `index.html`, copy to `dist/` |
| `snapshot.mjs` | Writes the explorer data from local checkouts of the public xcyOS repositories |
| `repo.json`, `repo-<n>.<hash>.json` | Explorer data: an index, and preview chunks fetched when a file is opened |
| `vercel.json` | Build command, output directory, headers |
| `fonts/` | Self-hosted Geist and Geist Mono, under the SIL Open Font License (`fonts/OFL.txt`) |

## Run it

The sources run as they are:

```sh
python3 -m http.server 8000
# open http://localhost:8000
```

Production build:

```sh
npm ci
npm run build      # writes dist/
```

Refresh the explorer data from checkouts of the two public repositories:

```sh
XCYOS_REPOS="xcyOS-infra=../xcyOS-infra,xcyOS-pkgs=../xcyOS-pkgs" node snapshot.mjs
```

The snapshot records the tree, sizes, line counts and the first 60 lines of each text file. Local machine
paths are redacted, and email addresses, IP addresses, tokens and key material are masked.

## Deployment

Vercel builds the `main` branch of this repository and serves it at [os.xcy.cx](https://os.xcy.cx/).
Nothing here uses GitHub Actions.

## Links

- Live site: [os.xcy.cx](https://os.xcy.cx/)
- xcy.labs: [xcy.cx](https://xcy.cx)
- GitHub: [github.com/xcycx](https://github.com/xcycx)
