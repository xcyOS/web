<div align="center">

# xcyOS · os.xcy.cx

**Zero overhead. Void underneath.**

The showcase site for [xcyOS](https://github.com/xcyOS/oxcy), a fast, quiet Linux built on
Void with one desktop of its own, two tuned kernels, snapshot rollback and a signed package repository.

### [→ os.xcy.cx](https://os.xcy.cx/)

[![os.xcy.cx: the hero with the ASCII glass cube of X, Y and /](.github/readme/hero.webp)](https://os.xcy.cx/)

</div>

## What this is

This repository holds the source of [os.xcy.cx](https://os.xcy.cx/): a dense front page and
twenty-two section pages, prerendered with [Next.js](https://nextjs.org/) 16 and React 19. The visuals are small
live simulations and drawings made in the browser.

Everything the site says about xcyOS comes from its repository,
[xcyOS/oxcy](https://github.com/xcyOS/oxcy): the files, the package templates, the kernel lock,
the release channels and every package on them. While that repository is private the site links nowhere into it and
shows about half of its files, documents, decisions and commits; see [Open or not](#open-or-not). The packages
are published at [xcyOS/pkgs](https://github.com/xcyOS/pkgs), which is open either way. Nothing is there before the first
publish: `lib/data/names.json` says whether the channel answers, the sync sets it, and until then no page links to a
channel or a package.

It is served at [os.xcy.cx](https://os.xcy.cx/), where its other addresses lead too, and asks search engines
to leave it out until the first packages are published. The address the images will have is written
on the pages and does not answer yet.

## A look around

| | |
| :---: | :---: |
| [![Source explorer](.github/readme/explorer.webp)](https://os.xcy.cx/git) | [![Boot simulation](.github/readme/boot.webp)](https://os.xcy.cx/boot) |
| **Source explorer.** The tree of xcyOS, line counts and file previews, filtered by name or language. | **Boot.** Limine with both kernels, then runit stage 1 and 2, down to the greeter. |
| [![The desktop, live](.github/readme/desktop.webp)](https://os.xcy.cx/desktop) | [![Installer simulation](.github/readme/installer.webp)](https://os.xcy.cx/install) |
| **Desktop.** oxcyde's canvas, cluster and overview, laying out the same windows. | **Installer.** The steps of `oxcy install --guided`, replayed. |

[![One package followed through five stages](.github/readme/trace.webp)](https://os.xcy.cx/#trace)

[![The stack: cards from the system tool to real hardware](.github/readme/stack.webp)](https://os.xcy.cx/stack)

## The pages

The [front page](https://os.xcy.cx/) holds every section in short: the cube, one package followed from its template to the disk, the desktop as films and as a canvas to move, and one card a section.

| Page | What it shows |
| --- | --- |
| [download](https://os.xcy.cx/download) | The testing channel as its signed index stands now: sort, filter, SHA-256, dependencies, sources, how to check a file |
| [mirrors](https://os.xcy.cx/mirrors) | Void's 34 mirrors on a map, by distance in time and in a list, measured live, with the commands to switch and how to run one |
| [repository](https://os.xcy.cx/repo) | Channels, key, ledger, what needs what |
| [install](https://os.xcy.cx/install) | Every screen, every layout |
| [verify](https://os.xcy.cx/verify) | Signatures, gates, attestations |
| [git](https://os.xcy.cx/git) | File explorer, commits with a diff viewer, a map of the tree, the releases |
| [oxcy](https://os.xcy.cx/oxcy) | Every command, crate, decision |
| [wiki](https://os.xcy.cx/wiki) | The manuals, references and decisions of the repository as linked, searchable articles |
| [desktop](https://os.xcy.cx/desktop) | Canvas, gestures, options |
| [oxcyde](https://os.xcy.cx/oxcyde) | xcywm, xcysh, apps, login |
| [stack](https://os.xcy.cx/stack) | Layers, crates, templates |
| [kernel](https://os.xcy.cx/kernel) | Policy, patches, lock |
| [tuning](https://os.xcy.cx/tuning) | Sysctl, services, udev |
| [boot](https://os.xcy.cx/boot) | The boot in seven stages, Limine, runit, boot guard |
| [rollback](https://os.xcy.cx/rollback) | Snapshots, guard, faults |
| [what ships](https://os.xcy.cx/ships) | Every package on the image |
| [manifesto](https://os.xcy.cx/manifesto) | Promises, rules, owners |
| [lineage](https://os.xcy.cx/lineage) | Void, driftwm, neri, Ryoku |
| [compare](https://os.xcy.cx/compare) | Four distributions, with sources |
| [roadmap](https://os.xcy.cx/roadmap) | Six phases, sourced |
| [questions](https://os.xcy.cx/faq) | The short answers |
| [legal](https://os.xcy.cx/legal) | Names, the licence of each part, how to get the source |

Twenty-one colour themes are built in (xcy-noir is the default: near-black and one red). A theme sets 37 values: surfaces, text, accents,
lines, glow, the palette of the cube and of the background board. The choice is remembered in the browser.

## In step with the repository

- **At build time** `scripts/sync.mjs` clones xcyOS and reads the numbers, commands, gates, crates,
  decisions, kernel policy, package lists, installer screens and commits out of its files
  (`lib/data/facts.json`), and the packages out of the signed index of the channel (`lib/data/live.json`).
  Without a network the build goes on with the committed copies and says so.
- **While a page is open** it asks `/api/live` (commits, channels, packages; kept five minutes),
  `/api/mirrors` (one request a mirror; kept ten minutes) and, when somebody opens a commit,
  `/api/commit/<sha>`. The footer says which commit the pages were built from and how far `main` has moved.

## Open or not

The sync asks GitHub, without a login, whether a visitor can open the repository, and writes the answer to
`lib/data/names.json`. Nothing else has to be changed when the repository opens or closes: one build does it.

- **Open:** the explorer has every file, every document and decision is an article, diffs come from GitHub, and
  files, commits and issues are links.
- **Not open:** [`lib/shown.mjs`](lib/shown.mjs) says what is shown. What it leaves out is in no file a visitor can fetch.
  A link into the repository leads to the same document in the wiki, or is plain text. The diffs of the newer half of
  the commits are files in `public/diffs/`, made from the clone, and Vercel, which cannot read a private repository,
  builds from the committed copies. So run `npm run sync` (or a build) here and commit it before a deploy.

`npm run links -- URL` fails when a page of a closed repository links into it or tells of something left out.
`XCYOS_OPEN=1 npm run build` shows the site as it will be once the repository is open.

## Another name

Every name, address and the tagline is in [`lib/data/brand.json`](lib/data/brand.json), with the same keys as the
`brand.json` of the system's repository. To give the site another set, on a clean checkout:

```sh
npm run rename -- /path/to/brand.json --dry    # says what would change
npm run rename -- /path/to/brand.json
```

It takes about two seconds and needs no network. It rewrites every text, file name and page address in one pass, and
stops with the checkout as it was when a new name already means something here or a spelling would stay behind. It
commits nothing, and ends with what a script cannot do: pictures to take again, the drawn icon, the domain. An agent
runs `node scripts/rename.mjs FILE --json` and reads one object: `ok`, `error`, `files`, `moved`, `todo`.

- **The old names** go to `lib/data/former.json`. From it come the redirects of the old addresses, the names in old
  commits and diffs, and what `npm run check-names` refuses. Renaming back is the same command.
- **The order does not matter.** The sync looks which names `main` of the system carries. While they are not the
  site's, it says so, keeps them as `was` in `lib/data/names.json`, and [`lib/brand.mjs`](lib/brand.mjs) shows
  everything under the site's names. [`scripts/brand.mjs`](scripts/brand.mjs) proves at each build that every shown
  path leads back to its file.

## The wiki

[/wiki](https://os.xcy.cx/wiki) turns the written knowledge of the repository into articles: the guides, the option
references, the decision log, and lists made from the source (commands, keys, packages, crates, gates, known failures).

- **Search** (`/` or `Ctrl K`) runs in the browser over the full text and jumps to the heading that matches.
- **Every article** has its contents, an information box, its source, its history with diffs, and a list of what links
  to it. Links show a preview on hover, tables sort and filter, code copies.
- **Around them**: all articles, categories, recent changes, statistics, a random article, Russian versions where the
  repository has one, and a print style. The other pages of the site point at the articles that go deeper.

`scripts/wiki/collect.mjs` reads the repository into `content/wiki/repo.json` (part of the sync, committed), and
`scripts/wiki.mjs` renders it and checks that every link and anchor exists; a dead one stops the build. To add an article:

- a document of the repository: one line in `scripts/wiki/docs.mjs`;
- a guide: a Markdown file in `content/wiki/` with `title`, `cat` and `say` on top; `[[slug]]` or `[[slug|text]]` links to an article;
- a list made from the source: a function in `scripts/wiki/made.mjs`.

## How it is built

- **Next.js 16.5, React 19, TypeScript.** App Router with Cache Components, Turbopack and the React
  Compiler. Every page is prerendered at build time; only the three small endpoints answer per request, from a cache.
- **Server first.** Every section is a Server Component. Only the live parts ship JavaScript: the theme
  picker, the cube, the simulations, the ASCII illustrations, the explorer, the live lists and the filters.
  Long lists are plain HTML with nothing to hydrate.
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
  HSTS and the usual security headers. Because the pages are static there are no nonces: the build hashes
  the inline scripts of each page into that page's own policy and fails if the final HTML holds one it does not allow.
- **Never an empty screen.** A graphics driver can take seconds over a shader. Until the engines have finished
  their first frame, the page shows a still of it: the board as one indexed PNG in the colours of the theme
  (28, 76 or 177 KB by screen size), the cube as text in the HTML. The engines start from the same frame.
- **Moving within the first second.** Direct3D inlines every call and unrolls every loop it can count: as one
  program the board took it 10 s on a fast Windows PC, and its second render target 12 s more at the first draw,
  with the whole page frozen. The board is now eight small programs with one target each. Five of them (34 ms on
  that PC) set the still's own cells in motion; the other three compile beside the page (2.2 s) and fade in.
- **Light first paint.** Long lists are `content-visibility: auto`, so the browser lays out and paints only what
  is near the viewport. Card hover lights are created on first use.
- **Self-hosted fonts.** Geist and Geist Mono through `next/font`, preloaded, under the SIL Open Font
  License (`app/fonts/OFL.txt`). Both files are subsets: weights 400 to 700 and the characters the page
  can show (Latin, Greek, punctuation, arrows, box drawing and block elements), 53 KB together instead
  of 141 KB. The large figures are set in Doto, a dot-matrix face of 5 KB, in their own file.

## Files

| Path | Purpose |
| --- | --- |
| `app/` | Layout (metadata, fonts, theme boot script), one folder a page, `api/`, `globals.css`, `pages.css`, the generated `themes.css`, robots and sitemap |
| `components/sections/` | The cards the pages are made of |
| `components/kit.tsx`, `lists.tsx` | Page frame, cards, bars, flows, the tree map and the crate graph; the long lists |
| `components/` | The client parts: menus, theme picker, hero stage, background, simulations, explorer, packages, mirrors, commits |
| `lib/data/` | What the pages render: the generated facts, live snapshot and themes, and the written stack, roadmap, comparison and mirrors |
| `lib/pages.ts` | The list of pages: menus, footer, sitemap and page heads come from it |
| `lib/icons.ts` | The pixel icons of the menu entries |
| `lib/live/` | The reader of an xbps index, the cached readings and the client side of them |
| `lib/links.ts` | Every link into xcyOS (files, channels, downloads) and to the upstream projects |
| `lib/engines/` | The two WebGL2 render engines and the 2D fallback, with typed entry points |
| `lib/workers/` | Worker entry points for the engines |
| `lib/sims/` | The boot and installer simulations, and the camera over the desktop's canvas |
| `public/shell/`, `lib/data/looks.json`, `plane.json` | Films, looks and windows of the real shell, made in xcyOS by `docs/assets/shell.py --site` |
| `lib/ascii.ts` | The ASCII art as frames of a character grid: the kernel and oxcyde drawings, the sign in the footer and the emblem of each page (drawn from its menu icon) |
| `lib/effects.ts` | Pointer and scroll effects: card lights, reveal, counters, meters |
| `scripts/build.mjs` | `npm run build`: syncs, builds, hashes the inline scripts into one policy a page, verifies |
| `scripts/sync.mjs`, `facts.mjs` | `npm run sync`: reads xcyOS and its releases into `lib/data/` |
| `content/wiki/`, `scripts/wiki.mjs`, `scripts/wiki/` | The wiki: its guides and collected documents, and what renders and checks them (`npm run wiki`) |
| `components/wiki/`, `lib/wiki*.ts` | The article frame, search, hover cards, history and lists of the wiki |
| `scripts/themes.mjs` | `npm run themes`: checks the contrast of every theme and writes `app/themes.css` |
| `scripts/stills.mjs` | `npm run stills`: takes the first frame of both engines from a running build; run it after a change to their picture |
| `scripts/board.mjs` | `npm run board`: paints that frame for every theme into `public/board/` (part of the build, not committed) |
| `scripts/licences.mjs`, `public/licenses/` | The licence texts of what the site shows of xcyOS (part of the sync) and of the packages in its own code (part of the build) |
| `scripts/snapshot.mjs` | Writes the explorer data from a local checkout of xcyOS |
| `scripts/rename.mjs`, `lib/names.mjs` | `npm run rename`: gives the site another name |
| `scripts/check-old-names` | `npm run check-names`: fails on a name from before today's |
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
npm test
npm run check-names
```

Two more need Playwright and a running build: `npm run firstpaint -- URL` fails if a page starts empty or
stands still while the board's long shaders compile, and
`npm run glcheck -- URL` fails on any WebGL error. `npm run links -- URL` fails on a link that leads nowhere: a page,
an anchor, a path or commit of xcyOS, or a release before one is out. After a release, `npm run cspcheck -- https://os.xcy.cx/`
fails if a page is served with a policy that blocks its own scripts.

The build reads xcyOS by itself. To read it without building, or from a local checkout:

```sh
npm run sync
XCYOS_DIR=../xcyos npm run sync
```

The snapshot records the tree, sizes, line counts and the first 60 lines of each text file. Local machine
paths are redacted, and email addresses, IP addresses, tokens and key material are masked. A file whose
preview would name the project that came before xcyOS keeps its entry but not its text, and the run
fails if such a name is left anywhere in the output. While the repository is private, only the files that
`lib/shown.mjs` shows are recorded.

## Deployment

`main` of this repository is what [os.xcy.cx](https://os.xcy.cx/) serves, through the Vercel project `xcyos`.
While the repositories are private, Vercel builds from a private copy of it on the owner's account, xcycx/xcyOS-site,
because its free plan does not build a private repository of an organization. So every commit is pushed to both:

```sh
git push https://github.com/xcyOS/web main
git push https://github.com/xcycx/xcyOS-site main      # this one deploys
```

Nothing here uses GitHub Actions.

Every link to source and history starts at `SOURCE` in [`lib/brand.mjs`](lib/brand.mjs), which is xcyOS/oxcy. Packages,
bug reports and requests for source go to xcyOS/pkgs, the `packages` address of `lib/data/brand.json`. After the first
publish there, the next build finds the channel, whether xcyOS/oxcy is open or not, and turns the package links and the
texts about them on by itself.

## License

The code of the site is released under the [MIT License](LICENSE).

These parts come from elsewhere and keep their own terms:

- **Fonts.** Geist and Geist Mono in `app/fonts/` are under the SIL Open Font License 1.1
  (`app/fonts/OFL.txt`). They are subsets of the original files, made with `scripts/subset-fonts.py`.
  Doto, the dot-matrix face of the large figures, is under the same license (`app/fonts/OFL-Doto.txt`).
- **What is read from xcyOS.** `public/explorer/`, `public/diffs/`, `content/wiki/repo.json` and the generated
  `lib/data/facts.json`, `live.json` and `compare-full.json` hold files, changes, documents and figures of
  [xcyOS/oxcy](https://github.com/xcyOS/oxcy). They stay under its licenses: GPL-3.0-or-later, with MIT and
  BSD-2-Clause parts. Its NOTICE and the full texts are in [`public/licenses/`](public/licenses/).
- **Pictures of the desktop.** The films and looks in `public/shell/` and the imp mark (`app/icon.svg`) are
  GPL-3.0-or-later, like the tree they were drawn in.
- **The map.** The outline in `lib/data/land.ts` is made from Natural Earth, which is in the public domain.
- **Dependencies.** Next.js, React and the build tools are installed from npm under their own licenses;
  none of their code is copied into this repository. What a build sends to a browser is named, with its licence texts, in
  `public/licenses/THIRD-PARTY-NOTICES.txt`.

The instrument look of the front page (figures in dots, a strip of stages with their real numbers, one bar for
one whole, distances that are measurements) was inspired by [suiron](https://aarondudar.dev/suiron-lab), and so were the
brackets inside the corners of a panel (MIT, Copyright (c) 2026 Aaron Dudar). The code here is our own.

## Links

- Live site: [os.xcy.cx](https://os.xcy.cx/)
- xcyOS: [github.com/xcyOS/oxcy](https://github.com/xcyOS/oxcy)
- Packages: [github.com/xcyOS/pkgs/releases](https://github.com/xcyOS/pkgs/releases), empty until the first publish
