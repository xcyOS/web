<div align="center">

# xcyOS · os.xcy.cx

**atomic void. zero overhead.**

The showcase site for xcyOS, a Void Linux distribution with snapshot rollback on every update.

### [→ os.xcy.cx](https://os.xcy.cx/)

[![os.xcy.cx: the hero with the ASCII glass cube of the xcy logo](.github/readme/hero.jpg)](https://os.xcy.cx/)

</div>

## What this is

This repository holds the source of [os.xcy.cx](https://os.xcy.cx/): one prerendered page built with
[Next.js](https://nextjs.org/) 16 and React 19. Every visual on the page is a small live simulation drawn
in the browser, written in the design language of [xcy.cx](https://xcy.cx).

xcyOS itself is a lab build. It comes as two images: premier carries the xcyOS desktop (the syndr compositor,
the yarro shell and the xcy-login greeter), mainstream carries niri, Hyprland and mango with their shells, and
labwc is the live session of both. A single lab image with every desktop builds, installs, updates and rolls
back in a VirtualBox lab; the two images have not been booted there yet, nothing has run on real hardware and
there is no public release. The site says the same.

The first version of the site was plain HTML, CSS and JavaScript with no framework. It is kept on the
[`v0`](https://github.com/xcyOS/web/tree/v0) branch.

| Branch | What it holds |
| --- | --- |
| [`main`](https://github.com/xcyOS/web/tree/main) | The Next.js site. This is what [os.xcy.cx](https://os.xcy.cx/) serves. |
| [`v0`](https://github.com/xcyOS/web/tree/v0) | The first, framework-free version, kept as it was. |

## A look around

| | |
| :---: | :---: |
| [![Source explorer](.github/readme/explorer.jpg)](https://os.xcy.cx/#source) | [![Boot simulation](.github/readme/boot.jpg)](https://os.xcy.cx/#boot) |
| **Source explorer.** The trees of the public repositories, line counts and file previews, loaded on demand. | **Boot.** Limine, then runit stage 1 and 2, down to the login on tty1. |
| [![Desktop simulation](.github/readme/desktop.jpg)](https://os.xcy.cx/#desktop) | [![Installer simulation](.github/readme/installer.jpg)](https://os.xcy.cx/#install) |
| **Desktops.** niri, Hyprland, mango and labwc, the mainstream image's compositors and the live session, laying out the same windows. | **Installer.** The steps of `xcy install --tui` on the premier image, replayed. |

[![The stack: cards from the toolchain to real hardware](.github/readme/stack.jpg)](https://os.xcy.cx/#stack)

## What is on the page

| Section | What it shows |
| --- | --- |
| [hero](https://os.xcy.cx/) | The xcy logo as a rotating ASCII glass cube, with an expanded view |
| [source](https://os.xcy.cx/#source) | A file explorer over the two public xcyOS repositories, [xcyOS/infra](https://github.com/xcyOS/infra) and [xcyOS/pkgs](https://github.com/xcyOS/pkgs): tree, filter, previews |
| manifesto | Six cards on rollback, the two images, upstream, kernel, the `xcy` toolchain and trust |
| [boot](https://os.xcy.cx/#boot) | The boot path as a replayable log |
| [desktop](https://os.xcy.cx/#desktop) | The mainstream image's three compositors and labwc, switchable, each with its own layout logic |
| [ecosystem](https://os.xcy.cx/#ecosystem) | The premier image's desktop: syndr and yarro, the project's own compositor and shell, with the xcy apps and the xcy-login greeter. What they do, how they run on Void, where they stand, and their repositories |
| [rollback](https://os.xcy.cx/#rollback) | A snapshot timeline; click a snapshot to roll back to it |
| [stack](https://os.xcy.cx/#stack) | Sixteen components, each marked lab-tested, built or open |
| [kernel](https://os.xcy.cx/#kernel) | The xcyOS kernel in detail: its layers, schedulers, the patch review, the three flavors, the release pipeline and the config policy |
| tuning | Kernel build gate, CPU, memory, I/O and network defaults |
| ships | Every package of the premier image's syndr install set, grouped |
| [install](https://os.xcy.cx/#install) | The installer's text interface, as the premier image shows it |
| [verify](https://os.xcy.cx/#verify) | How an image and a running machine are checked |
| xcy | The Rust toolchain behind the system and its commands |
| [lineage](https://os.xcy.cx/#lineage) | Where the ideas came from: Ryoku, Odyssey, Void spins |
| [roadmap](https://os.xcy.cx/#roadmap) | Six phases with six sourced steps each; it also drives the progress bar in the brief |
| [faq](https://os.xcy.cx/#faq) | Eleven questions |

Ten colour themes are built in (phosphor is the default) and the choice is remembered in the browser.

## How it is built

- **Next.js 16.5, React 19, TypeScript.** App Router with Cache Components, Turbopack and the React
  Compiler. The page is prerendered at build time; nothing is rendered per request.
- **Server first.** Every section is a Server Component. Only the live parts ship JavaScript: the theme
  picker, the cube, the four simulations, the two ASCII illustrations and the explorer.
- **Animation outside React.** React renders structure once. Everything that moves afterwards is written
  straight to the DOM or drawn on a canvas, so no animation frame ever costs a React render.
- **GPU first.** The cube and the circuit background render with WebGL2 on an `OffscreenCanvas` inside
  module workers, so the main thread stays idle. Without workers or WebGL2 the page falls back to
  main-thread GL and then to 2D canvas, and those fallbacks are loaded only when they are needed.
- **Calm at rest.** Hover and expand effects use transforms only, off-screen animations are paused, and
  `prefers-reduced-motion` gets a still page. A resting page does no main-thread work.
- **Accessible.** Labelled controls, high-contrast text, and zero violations in axe at desktop and phone
  widths. Without JavaScript the whole text of the page is still there.
- **Locked down.** A strict Content-Security-Policy (`default-src 'none'`, no `unsafe-inline` for scripts),
  HSTS and the usual security headers. Because the page is static there are no nonces: the build hashes
  every inline script and fails if the final HTML holds one the policy does not allow.
- **Light first paint.** The long static blocks are `content-visibility: auto` with their measured
  heights reserved in the stylesheet, so the browser lays out and paints only what is near the viewport
  and the scrollbar still tells the truth. Card hover lights are created on first use.
- **Self-hosted fonts.** Geist and Geist Mono through `next/font`, preloaded, under the SIL Open Font
  License (`app/fonts/OFL.txt`). Both files are subsets: weights 400 to 700 and the characters the page
  can show (Latin, Greek, punctuation, arrows, box drawing and block elements), 53 KB together instead
  of 141 KB.

## Files

| Path | Purpose |
| --- | --- |
| `app/` | Layout (metadata, fonts, theme boot script), the page, `globals.css`, robots and sitemap |
| `components/sections/` | One Server Component per section of the page |
| `components/` | The client parts: theme picker, hero stage, background, simulations, ASCII illustrations, explorer |
| `lib/data/` | The facts the sections render: stack, package set, roadmap, commands, ticker |
| `lib/engines/` | The two WebGL2 render engines and the 2D fallback, with typed entry points |
| `lib/workers/` | Worker entry points for the engines |
| `lib/sims/` | The boot, installer and desktop simulations |
| `lib/ascii.ts` | The ASCII illustrations of the kernel and ecosystem sections, as frames of a character grid |
| `lib/effects.ts` | Pointer and scroll effects: card lights, reveal, counters, nav highlight, exact section jumps |
| `scripts/build.mjs` | `npm run build`: builds, hashes the inline scripts into the policy, verifies |
| `scripts/snapshot.mjs` | Writes the explorer data from local checkouts of the public xcyOS repositories |
| `scripts/heights.mjs` | Measures the long blocks of a running build and rewrites the reserved heights in `globals.css` |
| `scripts/subset-fonts.py` | Rebuilds the two font subsets from the upstream Geist variable fonts (needs fontTools) |
| `public/explorer/` | Explorer data: an index, and preview chunks fetched when a file is opened |
| `next.config.ts` | Build options and response headers |
| `vercel.json` | Tells Vercel to build this as a Next.js project with `npm run build` |
| `LICENSE` | MIT License for the code of the site |

## Run it

Node.js 22 or newer.

```sh
npm ci
npm run dev        # http://localhost:3000
```

Production build, the same one Vercel runs:

```sh
npm run build
npm start
```

Checks:

```sh
npm run typecheck
npm run lint
```

Refresh the explorer data from checkouts of the two public repositories:

```sh
XCYOS_REPOS="infra=../infra,pkgs=../pkgs" npm run snapshot
```

The snapshot records the tree, sizes, line counts and the first 60 lines of each text file. Local machine
paths are redacted, and email addresses, IP addresses, tokens and key material are masked.

## Deployment

Vercel builds the `main` branch of this repository and serves it at [os.xcy.cx](https://os.xcy.cx/).
Every other branch gets a preview deployment. Nothing here uses GitHub Actions.

## License

The code of the site is released under the [MIT License](LICENSE).

Three things in this repository come from elsewhere and keep their own terms:

- **Fonts.** Geist and Geist Mono in `app/fonts/` are under the SIL Open Font License 1.1
  (`app/fonts/OFL.txt`). They are subsets of the original files, made with `scripts/subset-fonts.py`.
- **Explorer data.** `public/explorer/` holds file trees and excerpts of
  [xcyOS/infra](https://github.com/xcyOS/infra) and [xcyOS/pkgs](https://github.com/xcyOS/pkgs).
  That content belongs to those repositories and stays under their licenses (BSD 2-Clause).
- **Dependencies.** Next.js, React and the build tools are installed from npm under their own licenses;
  none of their code is copied into this repository.

## Links

- Live site: [os.xcy.cx](https://os.xcy.cx/)
- xcy.labs: [xcy.cx](https://xcy.cx)
- GitHub: [github.com/xcyOS](https://github.com/xcyOS)
