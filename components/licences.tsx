import texts from "@/lib/data/licences.json";

/** the full licence texts of what is shown of the tree; scripts/licences.mjs copies them out of it */
export const LicenceTexts = () => <p className="desc">{texts.map(([file, what], i) => <span key={file}>{i ? " · " : ""}<a className="ul" href={`/licenses/${file}`}>{what}</a></span>)}</p>;

/** under anything that shows files, documents or changes of the tree */
export const FromTheTree = () => <p className="hint">from xcyOS/oxcy: GPL-3.0-or-later, with MIT and BSD-2-Clause parts · <a className="ul" href="/licenses/NOTICE.txt">NOTICE</a> · <a className="ul" href="/legal#licences">licence texts</a></p>;
