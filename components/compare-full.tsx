import { SOURCE } from "@/lib/brand.mjs";
import full from "@/lib/data/compare-full.json";
import { blob } from "@/lib/tree";

const OWN = `${SOURCE}/blob/main/`;

const escape = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const text = (s: string) => escape(s).replace(/`([^`]+)`/g, "<code>$1</code>");

const HEADS = full.heads.map((name, i) => `<th scope="col" class="c${i}">${escape(name)}</th>`).join("");

/** One string instead of some seven hundred elements: the tables never change, so React has nothing to
    hydrate in them. Every value comes from the generated file and is escaped. */
const TABLES = full.groups.map(({ title, rows, note, sources }) => {
  const body = rows.map(([question, ...answers]) =>
    `<tr><th scope="row">${text(question)}</th>${answers.map((a, i) => `<td class="c${i}${a === "not stated" ? " no" : ""}" data-k="${escape(full.heads[i])}">${text(a)}</td>`).join("")}</tr>`).join("");
  const from = sources.map(([name, url], i) => { const at = url.startsWith(OWN) ? blob(url.slice(OWN.length)) : url; return at ? `<a class="ul c${i}" href="${escape(at)}">${escape(name)}</a>` : `<span class="c${i}">${escape(name)}</span>`; }).join(" ");
  return `<table class="cmp cmp-all cmx-t"><caption>${escape(title)}</caption><thead><tr><td></td>${HEADS}</tr></thead><tbody>${body}</tbody></table>`
    + (note ? `<p class="cmx-n">${text(note)}</p>` : "")
    + (from ? `<p class="cmx-s"><span>read from</span> ${from}</p>` : "");
}).join("");

const POINTS = full.groups.reduce((n, g) => n + g.rows.length, 0);

/** the long version of the comparison, folded: a native disclosure, with the column choice in CSS */
export function CompareFull() {
  return (
    <details className="cmx" id="compare-full">
      <summary><span className="cmx-l">the long version, with sources</span><span className="cmx-c">{POINTS} points in {full.groups.length} tables</span><i aria-hidden="true" /></summary>
      <fieldset className="cmx-p">
        <legend>next to xcyOS</legend>
        {full.heads.slice(1).map((name, i) => (
          <label key={name}><input type="checkbox" id={`cmx-${i + 1}`} defaultChecked />{name}</label>
        ))}
      </fieldset>
      <div dangerouslySetInnerHTML={{ __html: TABLES }} />
    </details>
  );
}
