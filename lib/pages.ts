import { OPEN, PUBLISHED } from "./links";

/** Every page of the site but the front one, in reading order: `hint` is its subject in a few words, `say` the line under it in the menus. The menus, the footer, the sitemap, the
    previous/next links and each page's own head and metadata are all made from this list. */

export type Group = "get" | "code" | "desktop" | "system" | "project";
export interface PageInfo { path: string; name: string; group: Group; title: string; lead: string; hint: string; say: string }

/** the articles of the wiki that go deeper than a page does: its slug and what the link says */
export const DEEPER: Readonly<Record<string, readonly (readonly [slug: string, text: string])[]>> = {
  "/download": [["packages", "every package"], ["releases", "how a release is made"]],
  "/repo": [["releases", "how a release is made"], ["packages", "every package"], ["upstreams", "where versions come from"]],
  "/install": [["installer", "the installer, step by step"], ["getting-started", "getting started"]],
  "/verify": [["gates", "the gates"], ["security-policy", "security policy"], ["known-failures", "known failures"]],
  "/git": [["tree-layout", "layout of the tree"], ["contributing", "contributing"], ["crates", "the crates"]],
  "/oxcy": [["oxcy-manual", "the manual"], ["oxcy-commands", "command reference"], ["shell-protocol", "shell protocol"]],
  "/desktop": [["keys-and-gestures", "keys and gestures"], ["xcywm-config", "every option"], ["window-rules", "window rules"], ["shaders", "write a background"]],
  "/oxcyde": [["xcywm", "the compositor"], ["xcysh", "the shell"], ["xcywm-ipc", "the IPC"], ["apps", "the apps"], ["xcygreet", "the login screen"]],
  "/stack": [["architecture", "how the parts fit"], ["owners", "who owns what"], ["rust-tiers", "what is Rust"]],
  "/kernel": [["kernels", "the whole story"], ["kernel-policy", "policy and patches"], ["kernel-patches", "how a patch gets in"]],
  "/tuning": [["defaults", "every default"], ["kernel-tuning", "the tuning package"]],
  "/boot": [["architecture", "from power button to window"], ["session", "how the session starts"]],
  "/rollback": [["updates-and-rollback", "updates and rollback"], ["lab", "the lab that breaks it"]],
  "/ships": [["packages", "package reference"], ["defaults", "what they are set to"]],
  "/manifesto": [["owners", "one owner for everything"], ["names", "what the names mean"]],
  "/compare": [["numbers", "how the numbers were read"]],
  "/roadmap": [["changelog", "changelog"]],
  "/faq": [["glossary", "glossary"], ["help", "getting help"]],
};

/** the menus: their name, and what the panel says beside its pages */
export const GROUPS: readonly (readonly [group: Group, label: string, title: string, text: string])[] = [
  ["get", "get it", "Take it from the source.", PUBLISHED ? "Signed packages today, the installer image next." : "The first packages next, then the installer image."],
  ["code", "code", "One tree.", OPEN ? "Every line, every commit and every decision, open to read." : "What it is made of, how it grows, and the decisions behind it."],
  ["desktop", "desktop", "A canvas without edges.", "A compositor and a shell grown together, in Rust."],
  ["system", "system", "What runs underneath.", "From the firmware to the login screen, and the way back."],
  ["project", "project", "Why it exists.", "The rules, the people it stands on, and what is left to do."],
];

export const PAGES: readonly PageInfo[] = [
  { path: "/download", name: "download", group: "get", title: "Everything we publish, by hand if you like.", hint: "packages, keys, checksums", say: "Every signed package, with its size and checksum", lead: "Every package, its size, its SHA-256 and its source, read from the index. Below: the first small install image, and how to check anything you take from here." },
  { path: "/mirrors", name: "mirrors", group: "get", title: "Where the bytes come from.", hint: "live status, 34 servers", say: "Which server is up, fast and fresh right now", lead: "Our packages come from one place, Void's from many. Each Void mirror is asked for its package index every few minutes; pick a near, fresh one, or run your own." },
  { path: "/repo", name: "repository", group: "get", title: "One way in: signed packages.", hint: "channels, key, ledger", say: "The channels, the key and the ledger", lead: "Everything ships as xbps packages signed with one RSA-4096 key: testing first, then promoted unchanged to stable, every release frozen in a ledger." },
  { path: "/install", name: "install", group: "get", title: "Every question first, then one install.", hint: "every screen, every layout", say: "Every screen, before you touch a disk", lead: "The installer asks everything first and writes nothing until you agree. Then every package installs from the full image, which was hashed before the disk was touched, or is downloaded by the small online one." },
  { path: "/verify", name: "verify", group: "get", title: "Trust nothing. Check it.", hint: "signatures, gates, attestations", say: "How to check anything you take from here", lead: "How to prove that a package, an image and a running machine are what they claim to be, and the gates the tree has to pass before any of them exists." },

  { path: "/git", name: "git", group: "code", ...(OPEN
    ? { title: "The whole tree, open.", hint: "code, commits, diffs, releases", say: "Files, commits and diffs, read right here", lead: "One public repository holds the desktop, the system tool, the kernels, the packages and the image builder. Read the code, follow the commits, open any diff, all without leaving this page." }
    : { title: "One tree for all of it.", hint: "code, commits, diffs, releases", say: "Files, commits and diffs, read right here", lead: "One repository holds the desktop, the system tool, the kernels, the packages and the image builder. It is not open yet. Until it is, you can read about half of it here, with the newest commits and what they changed." }) },
  { path: "/oxcy", name: "oxcy", group: "code", title: "One tool for the whole system.", hint: "every command, crate, decision", say: "Every command, crate and decision of the tool", lead: "The thing that builds the packages and the images is the thing that installs, updates, verifies and rolls back the machine. One Rust workspace, zero third-party crates in what is installed." },
  { path: "/wiki", name: "wiki", group: "code", title: "Everything written down.", hint: "guides, manuals, decisions", say: "Guides, manuals and every decision, searchable", lead: "The manuals, the option references and the decision log, made from the repository at every build, linked to each other and searchable down to the sentence." },

  { path: "/desktop", name: "desktop", group: "desktop", title: "A canvas, not workspaces.", hint: "canvas, gestures, options", say: "Pan, zoom and snap: the gestures and options", lead: "Windows keep the size they were given on a plane without edges, and the screen is a camera over it. Pan, zoom, snap, bookmark; every gesture has a mouse, keyboard and touch twin." },
  { path: "/oxcyde", name: "oxcyde", group: "desktop", title: "One compositor. One shell. One pixel grid.", hint: "xcywm, xcysh, apps, login", say: "The compositor, the shell, the apps, the login", lead: "xcywm and xcysh were grown together and ship together: one workspace, one version, one typed IPC, and one renderer under every surface you see." },

  { path: "/stack", name: "stack", group: "system", title: "Every part, and how far it has come.", hint: "layers, crates, templates", say: "Every layer, and how finished it is", lead: "What is built and packaged, what is only in the tree, and what is still open, from the firmware's first jump to the last pixel of the bar." },
  { path: "/kernel", name: "kernel", group: "system", title: "Two kernels from one recipe.", hint: "policy, patches, lock", say: "Two builds, their policy and their patches", lead: "Linux 7.3 with BORE, Clang ThinLTO and a policy written down line by line. One portable build, one for Zen 4 and Zen 5, every input pinned by its SHA-256." },
  { path: "/tuning", name: "tuning", group: "system", title: "Every default, with its reason.", hint: "sysctl, services, udev", say: "Each default, with the reason for it", lead: "The runtime side: what the defaults package sets, why each value is what it is, which services run, and how the machine checks itself after a boot." },
  { path: "/boot", name: "boot", group: "system", title: "From firmware to desktop.", hint: "Limine, runit, boot guard", say: "From the firmware to the login screen", lead: "One Limine menu for BIOS and UEFI, three runit stages, a guard that counts every boot from the initramfs on, and a login screen drawn by the desktop itself." },
  { path: "/rollback", name: "rollback", group: "system", title: "Break it tonight. Boot yesterday tomorrow.", hint: "snapshots, guard, faults", say: "Snapshots, and three ways back", lead: "Every update is bracketed by snapshots, survives a closed terminal and a power cut, and has three ways back when the machine never reaches the desktop." },
  { path: "/ships", name: "what ships", group: "system", title: "What is on the disk, and why.", hint: "every package on the image", say: "Every package that lands on the disk", lead: "The list the installer works from: every package that ends up on a xcyOS machine, group by group, each with the reason it is there." },

  { path: "/manifesto", name: "manifesto", group: "project", title: "Six promises, kept in code.", hint: "promises, rules, owners", say: "Six promises, and the rules behind them", lead: "What this project is for, the rules the tree is held to, and the one owner every concern has." },
  { path: "/lineage", name: "lineage", group: "project", title: "Whose work this stands on.", hint: "Void, driftwm, neri, Ryoku", say: "Whose work this is built on", lead: "xcyOS is built on other people's work, and says so: what came from where, under which licence, and what became of it here." },
  { path: "/compare", name: "compare", group: "project", title: "Next to the others, honestly.", hint: "four distributions, with sources", say: "Next to four others, with the sources", lead: "What this tree owns and what it stands on, what that weighs, and four other distributions beside it, each point read from their own pages." },
  { path: "/roadmap", name: "roadmap", group: "project", title: "Done, doing, next.", hint: "six phases, sourced", say: "Done, doing and next, step by step", lead: "Six phases of six steps. Every step names the decision, the document or the release that proves it, and the open ones say what is missing." },
  { path: "/faq", name: "questions", group: "project", title: "Questions, answered plainly.", hint: "the short answers", say: "Short answers to the usual questions", lead: "What it is, whether you can have it yet, and what happens when it breaks." },
  { path: "/legal", name: "legal", group: "project", title: "Whose names, whose terms, whose code.", hint: "names, licences, source", say: "Names, licences and how to get the source", lead: "What xcyOS is and is not connected with, which licence covers which part, and how to ask for the source of anything we hand out." },
];

export const pageAt = (path: string) => {
  const p = PAGES.find((x) => x.path === path);
  if (!p) throw new Error(`no page ${path}`);
  return p;
};
