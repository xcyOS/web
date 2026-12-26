import { Fx } from "../fx";
import { COMMANDS } from "@/lib/data/commands";
import { facts, kilo, toolCrates } from "@/lib/facts";
import { blob, tree } from "@/lib/tree";

const CRATES = toolCrates.map((c) => c.name);
/** [label, value, suffix?, counts up?] */
const FACTS: readonly (readonly [string, string, string?, boolean?])[] = [
  ["crates", String(CRATES.length), "", true], ["tests", String(facts.tests), "", true], ["gates", String(facts.gates.length), "", true], ["ADRs", String(facts.adrCount), "", true], ["commands", String(facts.commands.length), "", true],
  ["deps", "0"], ["rust", facts.rustVersion.replace(/\.0$/, "")], ["edition", "2024"], ["lines", kilo(toolCrates.reduce((a, c) => a + c.n, 0)).replace("k", ""), "k", true],
];

/** 12 / oxcy: the system tool. The numbers count up and the command list cycles once the card
    is on screen (lib/effects.ts); without scripts they simply show their values. */
export function OxcyTool() {
  return (
    <>
      <div className="card nvt fx rv">
        <Fx />
        <div className="nvt-l">
          <div className="fname">oxcy <span className="pver">STD-ONLY RUST</span></div>
          <p className="desc">One tool for the whole system. Kernel sync, package builds and publishing, images, install, update, rollback, settings, QA and the VM lab are a single Rust workspace, and what an installed system runs has zero third-party crates; only the developer commands use serde and toml. Where other projects reach for crates, oxcy carries its own tested pieces: a JSON codec, UTC time, a ustar writer, a native ISO9660 reader. <code>unsafe</code> is allowed in one crate only, <code>oxcy-sys</code>. Every command has a safety class (read, local, root, outward, system), and <code>oxcy agent may CMD</code> answers whether an AI agent may run it alone. A failed run leaves an incident with its likely causes and the commands that run its steps again.</p>
          <div className="crates" aria-label="workspace crates">{CRATES.map((c) => <a key={c} href={tree(`tools/crates/${c}`)}>{c}</a>)}</div>
          <div className="pacts">
            {FACTS.map(([label, value, suffix, counts]) => (
              <div className="pf" key={label}><span className="pk">{label}</span>{counts
                ? <span className="pv" data-count={value} data-suffix={suffix || undefined}>{value}{suffix}</span>
                : <span className="pv">{value}</span>}</div>
            ))}
          </div>
          <div className="eco-links"><a className="btn" href={tree("tools")}>tools/</a><a className="btn" href={blob("AGENTS.md")}>AGENTS.md</a><a className="btn" href={blob("docs/xcyos/README.md")}>the tool&apos;s guide</a><a className="btn" href={blob("docs/DECISIONS.md")}>every decision</a></div>
        </div>
        <div className="nvt-r">
          <div className="cmds">{COMMANDS.map(([command, what]) => <div key={command}><i aria-hidden="true" /><b>oxcy {command}</b><span>{what}</span></div>)}</div>
        </div>
      </div>
    </>
  );
}
