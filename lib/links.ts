import { SOURCE, SITE_SOURCE, BRAND, names, origin } from "./brand.mjs";

/** Every link the page makes into our repositories, in one place. The tree is one repository: the desktop, the
    system tool, the templates and the image builder. The signed packages are the GitHub Releases of another, which is
    open whether the tree is or not, and which takes bug reports and requests for source. */

/** whether a visitor can open the repository; the sync asks GitHub without a login. While it is closed a link into it
    leads to the same document in the wiki, or is no link at all: an <a> without an address is plain text, and a button
    without one is not drawn (globals.css) */
export const OPEN = names.open;
/** the address as a text; REPO is the link */
export const ADDRESS = SOURCE.slice(8);
export type Href = string | undefined;
const own = (url: string): Href => (OPEN ? url : undefined);

export const REPO = own(SOURCE);
export const SITE_REPO = own(SITE_SOURCE);
export const BRANCH = "main";

/** the recipe of a package */
export const template = (src: string) => own(`${SOURCE}/tree/${BRANCH}/${origin(`system/srcpkgs/${src}`)}`);
export const treeAt = (sha: string) => own(`${SOURCE}/tree/${sha}`);
export const commit = (sha: string) => own(`${SOURCE}/commit/${sha}`);

export const COMMITS = own(`${SOURCE}/commits/${BRANCH}`);
/** the repository of the packages */
const PKGS = BRAND.packages.replace(/\/releases\/download$/, "");
export const RELEASES = `${PKGS}/releases`;
export const ISSUES = `${PKGS}/issues`;
export const SECURITY = `${PKGS}/security/advisories/new`;

/** whether the first packages are out; until then no page links to a channel, a package or the ledger */
export const PUBLISHED = names.published;
/** the signed xbps repository: a channel is a GitHub release whose assets are the packages and the index.
    Before the first publish the name leads to the text that says how a channel works. */
export const CHANNEL = (c: "testing" | "stable"): Href => (PUBLISHED ? `${RELEASES}/tag/${c}` : "/wiki/releases");
/** a file of a channel, by the name it has there (`file` of a package in the live data) */
export const DOWNLOAD = (c: "testing" | "stable", file = "") => `${BRAND.packages}/${c}/${file}`;
export const LEDGER = `${RELEASES}/tag/ledger`;
export const LEDGER_JSON = `${BRAND.packages}/ledger/index.json`;
/** the address xbps reads, the same one oxcy-keyring ships */
export const PACKAGES = `${BRAND.packages}/testing`;
/** the online install image: a pre-release of its own, with its source beside it */
const TAG = "image-2026-12-26", ISO = "oxcy-online-2026-12-26.iso";
export const IMAGE = {
  page: `${RELEASES}/tag/${TAG}`,
  url: `${BRAND.packages}/${TAG}/${ISO}`,
  file: ISO,
  size: "239 MB",
  sha: "f91042e5f474fd4aede5c74951c1acd65735d06208ec0aba0768a3b002d0ce46",
} as const;
export const REPOSITORY_LINE = `repository=${PACKAGES}`;

/** the signing key: RSA-4096, signed-by xcyOS, shipped by oxcy-keyring */
export const KEY_FP = "5a:e3:66:17:05:de:e5:16:aa:27:3c:0b:56:4a:22:38";

/** upstreams, credited in NOTICE */
export const UP = {
  void: "https://voidlinux.org/",
  voidPackages: "https://github.com/void-linux/void-packages",
  mklive: "https://github.com/void-linux/void-mklive",
  driftwm: "https://github.com/malbiruk/driftwm",
  neri: "https://github.com/HamzaAkramv15/neri",
  yami: "https://github.com/Trendorin/yami",
  smithay: "https://github.com/Smithay/smithay",
  ryoku: "https://github.com/Ryoku-dev/ryoku",
  cachy: "https://cachyos.org/",
  cachyLinux: "https://github.com/CachyOS/linux",
  cachyPatches: "https://github.com/CachyOS/kernel-patches",
  bore: "https://github.com/firelzrd/bore-scheduler",
  omarchy: "https://github.com/omacom/omarchy",
  omarchyPkgs: "https://github.com/omacom/omarchy-pkgs",
  mainstreamOs: "https://mainstreamos.org/",
  limine: "https://github.com/limine-bootloader/limine",
  greetd: "https://git.sr.ht/~kennylevinsen/greetd",
  hardenedMalloc: "https://github.com/GrapheneOS/hardened_malloc",
  claudeDesktop: "https://github.com/soubarnak/Claude-Desktop-Void-Linux",
  elementaryCursors: "https://github.com/elementary/icons",
} as const;
