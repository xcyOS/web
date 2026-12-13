import { Fx, SectionHead } from "../chrome";
import { COMMANDS } from "@/lib/data/commands";

const CRATES = ["xcy", "xcy-common", "xcy-distro", "xcy-disk", "xcy-boot", "xcy-state", "xcy-install", "xcy-tui", "xcy-iso", "xcy-image", "xcy-live", "xcy-desktop", "xcy-net", "xcy-power", "xcy-secure", "xcy-gate", "xcy-sys", "xcy-ops", "xcy-audit", "xcy-qa", "xcy-challenge", "xcy-sysmaint"];
/** [label, value, suffix?, counts up?] */
const FACTS: readonly (readonly [string, string, string?, boolean?])[] = [
  ["crates", String(CRATES.length), "", true], ["tests", "1323", "", true], ["selftest", "432", "", true], ["ADRs", "117", "", true], ["templates", "48", "", true],
  ["deps", "0"], ["rust", "1.99"], ["edition", "2024"], ["lines ≈", "132", "k", true],
];

/** 11 / xcy: the Rust operating plane. The numbers count up and the command list cycles once the
    card is on screen (lib/effects.ts); without scripts they simply show their values. */
export function Xcy() {
  return (
    <>
      <SectionHead id="xcy" n="11">xcy</SectionHead>
      <div className="card xcy fx rv">
        <Fx />
        <div className="xcy-l">
          <div className="fname">xcy <span className="pver">STD-ONLY RUST</span></div>
          <p className="desc">One writer for the whole system. Build, sync, ISO, install, update, rollback, settings, QA and the VM lab are a single Rust workspace with zero third-party crates, so it builds offline on any host, Windows included. Where other projects reach for crates, xcy carries its own tested pieces: <code>xcy_common::json</code> instead of serde, <code>xcy_common::utc</code> instead of chrono, a std-only ustar writer and a native ISO9660 reader. <code>unsafe</code> is allowed in one crate only, <code>xcy-sys</code>. Its 49 quality gates run side by side and can be narrowed to what one image needs. A failed run leaves an incident with its likely causes, <code>xcy incident bundle</code> packs a redacted bug report, and <code>xcy agent brief</code> hands an AI agent the state of the checkout.</p>
          <div className="crates" aria-label="workspace crates">{CRATES.map((c) => <span key={c}>{c}</span>)}</div>
          <div className="pacts">
            {FACTS.map(([label, value, suffix, counts]) => (
              <div className="pf" key={label}><span className="pk">{label}</span>{counts
                ? <span className="pv" data-count={value} data-suffix={suffix || undefined}>{value}{suffix}</span>
                : <span className="pv">{value}</span>}</div>
            ))}
          </div>
        </div>
        <div className="xcy-r">
          <div className="cmds" id="cmds">{COMMANDS.map(([command, what]) => <div key={command}><b>xcy {command}</b><span>{what}</span></div>)}</div>
        </div>
      </div>
    </>
  );
}
