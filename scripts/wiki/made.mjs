// The articles that are lists: written from the facts the repository gave (lib/data/facts.json) and
// from the tool's own tables, as Markdown, so they get links, contents, search and history like the rest.
const cell = (s) => String(s ?? "").replace(/\|/g, "\\|").replace(/\s*\n\s*/g, " ").trim() || " ";
const code = (s) => (s ? `\`${String(s).replace(/`/g, "")}\`` : "");
const table = (head, rows) => `| ${head.join(" | ")} |\n|${head.map(() => "---").join("|")}|\n${rows.map((r) => `| ${r.map(cell).join(" | ")} |`).join("\n")}\n`;
const cap = (s) => s[0].toUpperCase() + s.slice(1);
const by = (list, key) => Object.entries(Object.groupBy(list, key));
const CLASS = { read: "reads only", local: "writes the checkout it runs in", root: "needs root", outward: "reaches past this machine", system: "changes the machine it runs on" };

/** [slug, category, title, say, source path, markdown] @param {any} f facts @param {any} b the bundle */
export const made = (f, b) => [
  ["oxcy-commands", "system", "Command reference", `All ${f.commands.length} commands of oxcy, with what each one may touch.`, "tools/crates/oxcy-common/src/commands.rs", `
Every command of \`oxcy\` stands in one table of its source, and its help, its completions and this list are made from it. The guide with examples is [[oxcy-manual]].

Each command has a safety class, which says what it may do before you run it:

${table(["Class", "Meaning"], Object.entries(CLASS).map(([k, w]) => [`**${k}**`, w]))}
${by(f.commands, (c) => c.s.replace(/\s*\(.*\)$/, "")).map(([s, list]) => `## ${cap(s.toLowerCase())}\n\n${list.map((c) => `### oxcy ${c.c}\n\n${cap(c.w.replace(/\s*\(v\d+[^)]*\)/g, ""))}. *Class: ${c.k}.*\n${c.sub.length ? `\n${table(["Command", "What it does", "Class"], c.sub.map((x) => [code(`oxcy ${x.c}`), x.w, x.k]))}` : ""}`).join("\n")}`).join("\n")}`],

  ["keys-and-gestures", "desktop", "Keys and gestures", "Every default binding of the desktop: trackpad, mouse and keyboard.", "xcywm/compositor/README.md", `
What the desktop does out of the box. Every binding can be changed in \`config.toml\`; see [[xcywm-config]].

${[...f.bindings, ...f.shell].map((t) => `## ${cap(t.h)}\n\n${table(t.head, t.rows)}`).join("\n")}`],

  ["installer", "start", "The installer, step by step", `The ${f.steps.length} questions the installer asks, and the disk layouts it can make.`, "tools/crates/oxcy-install", `
The installer asks everything first and writes nothing until you agree. After that it needs no network: every package comes from the medium, which is checked before the disk is touched. The [installation page](/install) shows each screen.

## The questions

${table(["Step", "Kind", "What it is about"], f.steps.map((s) => [s.t, s.kind, s.w]))}
## Disk layouts that are tested

Each of these is installed and booted in [[lab|the lab]].

${table(["Layout", "Filesystem", "Boot loader", "Firmware", "Encrypted"], f.matrix.map((m) => [code(m.n), m.fs, m.boot, m.efi ? "UEFI" : "BIOS", m.luks ? "yes" : "no"]))}`],

  ["kernel-policy", "kernel", "Kernel policy and patches", "Every configuration value the kernels must have, and every patch in them.", "system/srcpkgs/linux-xcyos", `
The values both kernels are held to. The build stops when one of them is not what this list says. How a patch gets in is told in [[kernel-patches]], the whole story in [[kernels]].

${f.policy.map((g) => `## ${cap(g.g)}\n\n${table(["Option", "Value", "Why"], g.items.map((i) => [code(i.s), code(i.v), i.w]))}`).join("\n")}
## Patches

${f.patches.length} patches, applied in this order.

${table(["Patch", "Verdict", "What it does"], f.patches.map((p) => [code(p.p), p.v, p.w]))}
## The lock

A build takes exactly these inputs, and nothing newer.

${table(["Input", "Value"], f.lock.map((l) => [code(l.k), code(l.v)]))}`],

  ["defaults", "kernel", "System defaults", "Each kernel setting, service and rule the system starts with, and the reason for it.", "system/srcpkgs/oxcy-defaults", `
What the defaults packages set. Each file can be overridden by one of the same name under \`/etc\`.

## Kernel settings

${by(f.sysctl, (s) => s.g).map(([g, list]) => `### ${cap(g || "general")}\n\n${table(["Setting", "Value", "Why"], list.map((s) => [code(s.k), code(s.v), s.w]))}`).join("\n")}
## Services

${table(["Service", "State", "What it is"], f.services.map((s) => [code(s.n), s.on, s.w]))}
## Files

${table(["File", "What it does"], f.defaults.map((d) => [code(d.f), d.w]))}`],

  ["packages", "packages", "Package reference", "Every package we build, and every package an installed system starts with.", "system/srcpkgs", `
## Packages we build

Each has a template in the tree and is signed when it is published. Their files, sizes and checksums are on the [download page](/download).

${f.templates.map((t) => `### ${t.n}\n\n${cap(t.w)}. Version ${t.v}, revision ${t.r}, licence ${t.l}. The template is [${t.p}](/${t.p}).\n`).join("\n")}
## What an installed system starts with

${f.image.map((g) => `### ${cap(g.g)}\n\n${table(["Package", "Why it is there"], g.p.map((p) => [`${code(p.n)}${p.own ? " (ours)" : ""}`, p.w]))}`).join("\n")}`],

  ["crates", "build", "The crates", `The ${f.crates.length} Rust crates of the tree, what each does and what it uses.`, "tools/crates", `
Two workspaces: the system tool, which uses nothing but Rust's standard library as it is installed, and the desktop.

${[["The system tool", "tools/"], ["The desktop", "xcywm/"]].map(([t, at]) => { const list = f.crates.filter((c) => c.at.startsWith(at)); return `## ${t}\n\n${list.length} crates, ${list.reduce((n, c) => n + c.n, 0).toLocaleString("en")} lines.\n\n${table(["Crate", "Lines", "What it does", "Uses"], list.map((c) => [`[${c.name}](/${c.at})`, c.n.toLocaleString("en"), c.w, c.deps.map(code).join(", ")]))}`; }).join("\n")}`],

  ["owners", "build", "Who owns what", "One owner for every concern: the part of the tree that decides it.", "OWNERS.toml", `
Every concern of the system has exactly one owner. A second part that starts doing the same job fails a gate.

${table(["Concern", "Owner", "What that means"], f.owners.map((o) => [o.c, code(o.o), o.w]))}`],

  ["gates", "build", "The gates", `The ${f.gates.length} checks the tree has to pass before anything ships.`, "tools/crates/oxcy-ops/src/selftest.rs", `
\`oxcy selftest\` runs all of these on the machine in front of you; nothing runs in a hosted service. \`oxcy selftest --only NAME\` runs one. Every bug that is fixed leaves a gate or a test behind.

${by(f.gates, (g) => g.area).map(([a, list]) => `## ${cap(a)}\n\n${table(["Gate", "What it checks"], list.map((g) => [code(g.id), g.w]))}`).join("\n")}`],

  ["known-failures", "build", "Known failures", "What an error message means, and what to do about it.", "tools/crates/oxcy-common/src/incident.rs", `
When a build, an image or a lab round fails, \`oxcy\` compares its output with this list and names the cause. Every failure that cost somebody time gets an entry. Search this page for the words you see on your screen.

${b.hints.map((h) => `## ${cap(h.id.replace(/-/g, " "))}\n\n**You see:** ${h.signature.map(code).join(" and ")}\n\n**Cause:** ${h.cause}.\n\n**What to do:** ${h.remedy}.\n`).join("\n")}`],

  ["playbook", "build", "The playbook", "Every step of every long command: what it needs, where its log is, how to run it again.", "tools/crates/oxcy-common/src/playbook.rs", `
\`oxcy agent explain NAME\` prints one of these in the terminal, and a failed run prints the ones it needs. \`{step}\` stands for the name of the step.

${by(b.steps, (s) => s.scope).map(([scope, list]) => `## ${scope}\n\n${list.map((s) => `### ${s.id === "*" ? `Any step of ${scope}` : s.id}\n\n${cap(s.what)}.\n\n* **Needs:** ${s.needs || "nothing"}\n* **Log:** ${(s.logs || []).join("; ") || "none"}\n* **Run it again:** ${code(s.rerun)}\n\nCheck, in this order:\n\n${(s.check || []).map((c, i) => `${i + 1}. ${c}`).join("\n")}\n`).join("\n")}`).join("\n")}`],
];
