import type { CSSProperties } from "react";
import { Fx } from "../fx";
import { CompareFull } from "../compare-full";
import { COMPARE, COMPARE_HEAD, INSTALLED, LAYERS, PROGRAMS, PROGRAMS_TOTAL } from "@/lib/data/compare";
import { UP } from "@/lib/links";
import { blob } from "@/lib/tree";

const LARGEST = Math.max(...PROGRAMS.map(([, , mb]) => mb));

/** 14 / compare: what the tree owns and what it stands on, what that weighs, and four projects beside it */
export function Compare() {
  return (
    <>
      <div className="tune">
        <div className="card tn tn-w fx rv"><Fx />
          <div className="tn-h"><span className="mon-sig">OURS {"//"} UNDERNEATH</span><span className="k">what this tree owns, what it stands on</span></div>
          <p className="desc">Not a set of dotfiles over someone else&apos;s desktop. The parts you see, boot and update with are built, tested and signed from <b>one tree</b>, and a change that crosses two of them is one commit and one update. Everything Void already does well stays Void&apos;s.</p>
          <table className="cmp cmp-own">
            <thead><tr><th scope="col">layer</th><th scope="col">ours</th><th scope="col">underneath</th></tr></thead>
            <tbody>
              {LAYERS.map(([layer, ours, url, base, upstream]) => (
                <tr key={layer}><th scope="row">{layer}</th><td data-k="ours"><a className="ul" href={url}>{ours}</a></td><td data-k="underneath"><a className="ul" href={upstream}>{base}</a></td></tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="card tn fx rv"><Fx />
          <div className="tn-h"><span className="mon-sig">WEIGHT {"//"} ON DISK</span><span className="k">{PROGRAMS_TOTAL} for all of them</span></div>
          <ul className="wgt">
            {PROGRAMS.map(([name, what, mb]) => (
              <li key={name}><span className="wgt-n">{name}</span><span className="wgt-w">{what}</span><span className="wgt-v">{mb.toFixed(1)} MB</span><i aria-hidden="true" style={{ "--p": mb / LARGEST } as CSSProperties} /></li>
            ))}
          </ul>
          <p className="hint">program files in the packages of 2026-12-22 · Void&apos;s shared libraries not counted</p>
        </div>

        <div className="card tn fx rv"><Fx />
          <div className="tn-h"><span className="mon-sig">INSTALLED {"//"} IN THE LAB</span><a className="k ul" href={blob("docs/xcyos/NUMBERS.md")}>how each was read</a></div>
          <dl className="tel">
            {INSTALLED.map(([k, v]) => <div key={k} className="tel-r"><dt>{k}</dt><dd>{v}</dd></div>)}
          </dl>
          <p className="hint">one fresh install in a virtual machine without 3D, 2026-12-22, lab agent included · real hardware is still to be measured, so there is no boot time, idle CPU or GPU figure here</p>
        </div>

        <div className="card tn tn-w fx rv"><Fx />
          <div className="tn-h"><span className="mon-sig">NEXT TO {"//"} OTHER DISTRIBUTIONS</span><a className="k ul" href={blob("docs/xcyos/COMPARE.md")}>COMPARE.md</a></div>
          <CompareFull />
          <table className="cmp cmp-all cmp-short">
            <thead><tr><td />{COMPARE_HEAD.map((name) => <th key={name} scope="col">{name}</th>)}</tr></thead>
            <tbody>
              {COMPARE.map(([question, ...answers]) => (
                <tr key={question}><th scope="row">{question}</th>{answers.map((a, i) => <td key={COMPARE_HEAD[i]} data-k={COMPARE_HEAD[i]}>{a}</td>)}</tr>
              ))}
            </tbody>
          </table>
          <p className="desc cmp-out">xcyOS is the youngest and least proven of the five, and the others are ahead in places. <a className="ul" href={UP.omarchy}>Omarchy</a> is a complete workstation that works today. <a className="ul" href={UP.ryoku}>Ryoku</a> gave this tree the ideas for its layout and its boot guard, and has a Void edition you can install now. <a className="ul" href={UP.mainstreamOs}>Mainstream OS</a> is the friendliest for a first Linux. <a className="ul" href={UP.cachy}>CachyOS</a> rebuilds much of Arch for newer CPUs, and both of our kernels start from its tree and patches. This one is for an infinite canvas, a small base and runit.</p>
        </div>
      </div>
    </>
  );
}
