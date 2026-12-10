# os.xcy.cx

The xcyOS showcase site. Plain static HTML, CSS and JS in the design language of
[xcy.cx](https://xcy.cx). The sources run as-is; production adds one small build step.

- `index.html` – the page
- `styles.css` – tokens and layout (Geist / Geist Mono, mint "signal" and amber tones)
- `main.js` – every visual is a small live simulation: the ASCII xcy glass cube, the boot log,
  the niri/Hyprland layout, the snapper rollback, the installer TUI
- `fonts/` – self-hosted Geist and Geist Mono (OFL)
- `build.mjs` – `npm run build`: minifies `main.js` / `styles.css` with esbuild into
  content-hashed `dist/assets/` files (cached for a year) and rewrites `index.html`
- `vercel.json` – build command, output dir `dist`, headers

- `snapshot.mjs` – writes `repo.json` and the `repo-<n>.<hash>.json` preview chunks for the source
  explorer from a local checkout of the xcyOS repository (`XCYOS_REPO=/path node snapshot.mjs`)

Deployed by Vercel's Git integration from this repository's root.
Nothing here touches GitHub Actions.

Preview locally:

```sh
python3 -m http.server 8000
```
