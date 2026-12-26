// What the wiki is made of: its categories in reading order, and which documents of the repository
// become articles. Paths are the repository's own under the names the site shows (lib/brand.mjs);
// `title` and `say` are only given where the document's first heading or paragraph does not serve.
export const CATS = [
  ["start", "Start here", "What xcyOS is, how to get it running, and how it keeps itself running."],
  ["desktop", "The desktop", "xcywm, xcysh, the login screen and the apps: every option, rule and command."],
  ["system", "The system tool", "oxcy, one command for the whole machine: installing, updating, checking and settings."],
  ["kernel", "Kernel and tuning", "What the two kernels are made of, their policy, patches, and the defaults around them."],
  ["packages", "Packages and releases", "How a change becomes a signed package, and how packages become an image."],
  ["build", "Building and testing", "The gates, the lab, the tools, and what each failure means."],
  ["decisions", "Decisions", "The log of every decision: what was chosen, what was not, and why."],
];

/** [slug, category, path, title, say] */
export const DOCS = [
  ["changelog", "start", "CHANGELOG.md", "Changelog", "What changed, release by release."],
  ["numbers", "start", "docs/xcyos/NUMBERS.md", "Sizes and numbers", "Every size and count the project publishes, with its date and how to read it again."],
  ["contributing", "start", "CONTRIBUTING.md", "Contributing", "How changes land, and the rules they follow."],
  ["security-policy", "start", "SECURITY.md", "Security policy", "How to report a problem privately, and what is in scope."],

  ["xcywm", "desktop", "xcywm/compositor/README.md", "xcywm, the compositor", "The infinite canvas compositor: what it does, how to install it, and how to drive it."],
  ["xcywm-config", "desktop", "xcywm/compositor/docs/config.md", "xcywm configuration", "Every option of config.toml, its default and what it does."],
  ["window-rules", "desktop", "xcywm/compositor/docs/window-rules.md", "Window rules", "Match windows by app and title, and decide where they open and how they behave."],
  ["session", "desktop", "xcywm/compositor/docs/session.md", "The session", "How a xcywm session starts, what it exports and how it ends."],
  ["xcywm-ipc", "desktop", "xcywm/compositor/docs/ipc.md", "xcywm IPC", "The socket and the messages: ask xcywm what it shows, and tell it what to do."],
  ["xcywm-cli", "desktop", "xcywm/compositor/docs/cli.md", "xcywm command line", "Every command and option of the xcywm binary."],
  ["shaders", "desktop", "xcywm/compositor/docs/shaders.md", "Background shaders", "Write a background in GLSL: the uniforms, the rules and examples."],
  ["gigapixel-wallpapers", "desktop", "xcywm/compositor/docs/gigapixel-wallpapers.md", "Gigapixel wallpapers", "A picture larger than any screen, streamed as tiles under the canvas."],
  ["xcysh", "desktop", "xcywm/shell/README.md", "xcysh, the shell", "Bar, dock, launcher, notifications, settings and lock screen in one program."],
  ["xcysh-config", "desktop", "xcywm/shell/docs/CONFIG.md", "xcysh configuration", "Every setting of the shell, with its default."],
  ["xcysh-defaults", "desktop", "xcywm/shell/docs/DEFAULTS.md", "xcysh defaults", "What the shell does before you touch a setting, and why."],
  ["xcysh-games", "desktop", "xcywm/shell/docs/GAMES.md", "Games", "What happens on the desktop while a game runs."],
  ["xcysh-health", "desktop", "xcywm/shell/docs/HEALTH-JSON.md", "Shell health report", "The machine-readable state of the shell, field by field."],
  ["xcysh-security", "desktop", "xcywm/shell/docs/SECURITY.md", "Shell security", "What the shell trusts, what it does not, and how it keeps the two apart."],
  ["xcygreet", "desktop", "xcywm/login/README.md", "xcygreet, the login screen", "The greeter drawn by the desktop itself."],
  ["apps", "desktop", "xcywm/apps/README.md", "The apps", "The programs that come with the desktop."],
  ["xcyfiles", "desktop", "xcywm/apps/files/README.md", "xcyfiles", "The file manager."],
  ["xcyview", "desktop", "xcywm/apps/view/README.md", "xcyview", "The picture viewer."],
  ["xcyplay", "desktop", "xcywm/apps/play/README.md", "xcyplay", "The media player."],
  ["xcyshot", "desktop", "xcywm/apps/shot/README.md", "xcyshot", "The screenshot tool."],

  ["oxcy-manual", "system", "docs/xcyos/OXCY.md", "The oxcy manual", "The user guide of the system tool, command by command."],
  ["system-tool", "system", "docs/xcyos/README.md", "About the system tool", "What the tool ships, how it is checked, and where its guides are."],
  ["shell-protocol", "system", "docs/xcyos/SHELL-PROTOCOL.md", "Shell protocol", "The protocol between oxcy and the desktop shell."],
  ["rust-tiers", "system", "docs/xcyos/RUST-TIERS.md", "What is Rust", "Which parts of the system are Rust, which are not, and what would change that."],

  ["kernels", "kernel", "docs/xcyos/KERNEL.md", "The kernels", "What they are made of, how patches are reviewed, sched_ext and AutoFDO."],
  ["kernel-tuning", "kernel", "system/srcpkgs/oxcy-tuning/files/README.md", "Kernel tuning package", "The runtime side of the kernel: what the package sets and how to undo it."],
  ["kernel-patches", "kernel", "system/srcpkgs/linux-xcyos/files/patches/README.md", "Kernel patches", "Where patches come from and the rules a patch has to pass."],

  ["releases", "packages", "release/README.md", "The package repository", "Channels, keys, the ledger, and how a package gets from a commit to your disk."],
  ["image-builder", "packages", "installation/mklive/FORK.md", "The image builder", "What the image builder changes, and why it is a fork."],
  ["upstreams", "packages", "docs/xcyos/UPSTREAM-MAP.md", "Upstream map", "Upstream versions and where each of them comes from."],
  ["tree-layout", "packages", "docs/structure.md", "Layout of the tree", "Every path of the repository and the one job it has."],
  ["claude-desktop", "packages", "system/srcpkgs/claude-desktop-xcyos/files/README.md", "Claude Desktop", "The package that builds Claude Desktop on your own machine."],
  ["claude-desktop-packaging", "packages", "system/srcpkgs/claude-desktop-xcyos/files/docs/packaging.md", "Claude Desktop: packaging", "How the package is put together."],
  ["claude-desktop-cowork", "packages", "system/srcpkgs/claude-desktop-xcyos/files/docs/cowork.md", "Claude Desktop: Cowork", "What Cowork needs on this system."],
  ["claude-desktop-updates", "packages", "system/srcpkgs/claude-desktop-xcyos/files/docs/update-script.md", "Claude Desktop: updates", "How a new version is found, checked and built."],
  ["claude-desktop-help", "packages", "system/srcpkgs/claude-desktop-xcyos/files/docs/troubleshooting.md", "Claude Desktop: troubleshooting", "What goes wrong, and the fix for each."],

  ["lab", "build", "docs/xcyos/LAB.md", "The lab", "Virtual machines that install, break and repair the system before anyone else does."],
  ["shell-quality", "build", "xcywm/shell/docs/QUALITY.md", "Shell quality", "The checks and budgets the shell is held to."],
  ["shell-handbook", "build", "xcywm/shell/docs/handbook.md", "Shell handbook", "Working on the shell: where things are and how to change them."],
  ["shell-design", "build", "xcywm/shell/docs/design/README.md", "Shell design", "The visual language of the desktop."],
  ["compositor-testing", "build", "xcywm/compositor/dev/docs/testing.md", "Testing the compositor", "The map of the test suite and its rules."],
  ["compositor-nested", "build", "xcywm/compositor/dev/docs/nested.md", "Running xcywm nested", "xcywm in a window of your own session."],
  ["compositor-profiling", "build", "xcywm/compositor/dev/docs/profiling.md", "Profiling the compositor", "Finding out where the time goes."],
  ["compositor-multi-gpu", "build", "xcywm/compositor/dev/docs/multi-gpu.md", "Several GPUs", "How xcywm renders on one GPU and shows on another."],
  ["compositor-caveats", "build", "xcywm/compositor/dev/docs/caveats.md", "Compositor caveats", "Rules and pitfalls to know before changing the compositor."],
  ["smithay-notes", "build", "xcywm/compositor/dev/docs/smithay-api.md", "Smithay notes", "Notes on the library xcywm is built on."],
  ["config-reference-format", "build", "xcywm/compositor/dev/docs/reference-config-format.md", "Config reference format", "How the option reference is written, so that documents can be made from it."],
];

/** translations: slug → [language, its name, path] */
export const TRANSLATED = [
  ["xcysh-config", "ru", "Русский", "xcywm/shell/docs/CONFIG.ru.md", "Настройка xcysh"],
  ["xcysh-defaults", "ru", "Русский", "xcywm/shell/docs/DEFAULTS.ru.md", "Значения по умолчанию"],
  ["xcysh-security", "ru", "Русский", "xcywm/shell/docs/SECURITY.ru.md", "Безопасность оболочки"],
];

export const DECISIONS = "docs/DECISIONS.md";
export const SHELL_ADRS = "xcywm/shell/docs/adr/";
export const GLOSSARY = "xcywm/shell/docs/GLOSSARY.md";
