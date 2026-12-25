// Markdown to the HTML of an article: headings with anchors GitHub would give them, code with colours,
// tables that scroll, and links that stay in the wiki when their target is an article. Raw HTML in a
// document is text unless it is one of a few harmless tags.
import { Marked } from "marked";

export const esc = (s) => s.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
const unesc = (s) => s.replace(/&(amp|lt|gt|quot|#39);/g, (_, c) => ({ amp: "&", lt: "<", gt: ">", quot: '"', "#39": "'" })[c]);
export const plain = (html) => unesc(html.replace(/<[^>]+>/g, "")).replace(/\s+/g, " ").trim();

/** ids the frame of every page already has: a heading of that name is numbered from 1 */
const TAKEN = ["bg", "top", "src", "longest", "linked", "see-also"];

/** the anchor GitHub gives a heading; a second one of the same name gets a number */
export function slugger() {
  const seen = new Map(TAKEN.map((id) => [id, 1]));
  return (text) => {
    const s = text.toLowerCase().replace(/[^\p{L}\p{M}\p{N}\p{Pc}\- ]/gu, "").replace(/ /g, "-") || "section", n = seen.get(s) ?? 0;
    seen.set(s, n + 1);
    return n ? `${s}-${n}` : s;
  };
}

const RUST = "as async await break const continue crate dyn else enum extern false fn for if impl in let loop match mod move mut pub ref return self Self static struct super trait true type unsafe use where while", GLSL = "void float int bool vec2 vec3 vec4 mat2 mat3 mat4 uniform in out const if else for while return struct precision highp mediump sampler2D varying", SH = "if then else elif fi for in do done while case esac function return export local set sudo exit";
const word = (list) => new RegExp(`\\b(?:${list.split(" ").join("|")})\\b`, "y");
/** per language, in order: [class, sticky pattern] @type {Record<string, [string, RegExp][]>} */
const LANGS = {
  toml: [["c", /#.*/y], ["s", /"""[\s\S]*?"""|"(?:\\.|[^"\\\n])*"|'[^'\n]*'/y], ["k", /^[ \t]*\[\[?[^\]\n]+\]\]?/my], ["f", /[\w.-]+(?=\s*=)/y], ["n", /\b(?:true|false|-?\d[\w.:-]*)\b/y]],
  json: [["f", /"(?:\\.|[^"\\\n])*"(?=\s*:)/y], ["s", /"(?:\\.|[^"\\\n])*"/y], ["n", /-?\b\d[\d.eE+-]*\b|\b(?:true|false|null)\b/y]],
  rust: [["c", /\/\/.*|\/\*[\s\S]*?\*\//y], ["s", /r#*"[\s\S]*?"#*|b?"(?:\\[\s\S]|[^"\\])*"|'(?:\\.|[^'\\\n])'/y], ["k", word(RUST)], ["f", /\b[a-z_]\w*!?(?=\()/y], ["n", /\b\d[\w.]*\b/y], ["t", /\b[A-Z]\w*\b/y]],
  glsl: [["c", /\/\/.*|\/\*[\s\S]*?\*\//y], ["k", /#\w+/y], ["k", word(GLSL)], ["f", /\b\w+(?=\()/y], ["n", /\b\d[\d.eE]*\b/y]],
  sh: [["c", /(?<![\w$&{(])#.*/y], ["s", /"(?:\\[\s\S]|[^"\\])*"|'[^']*'/y], ["t", /\$\{?[\w@*#?]+\}?/y], ["k", word(SH)], ["n", /(?<=\s)--?[A-Za-z][\w-]*/y]],
  diff: [["s", /^\+.*/my], ["d", /^-.*/my], ["k", /^@@.*/my]],
};
const ALIAS = { bash: "sh", shell: "sh", console: "sh", zsh: "sh", ini: "toml", conf: "toml", desktop: "toml", rs: "rust", c: "glsl", frag: "glsl", jsonc: "json", patch: "diff" };

/** code as HTML: what a rule takes gets its colour, everything else is text */
export function colour(code, lang) {
  const rules = LANGS[ALIAS[lang] ?? lang];
  if (!rules || code.length > 40_000) return esc(code);
  let out = "", text = "", at = 0;
  next: while (at < code.length) {
    for (const [cls, re] of rules) {
      re.lastIndex = at;
      const m = re.exec(code);
      if (m?.[0]) { out += `${esc(text)}<i class="z${cls}">${esc(m[0])}</i>`; text = ""; at += m[0].length; continue next; }
    }
    // a word is taken whole, so that a rule never starts in the middle of one
    const w = /[\w-]+|[\s\S]/y; w.lastIndex = at;
    const m = w.exec(code)[0];
    text += m; at += m.length;
  }
  return out + esc(text);
}

const SAFE = /^<\/?(?:kbd|br|sub|sup|details|summary|b|i|em|strong)\s*\/?>/i;
/** the raw HTML of a document: a few plain tags stay, pictures give way to their description, the rest goes */
const html = (s) => s.replace(/<!--[\s\S]*?-->/g, "").replace(/<[^>]*>/g, (t) => (SAFE.test(t) ? t.toLowerCase() : ""));

/** @param {string} md @param {(href: string) => { href: string, text?: string } | null} resolve
 *  @returns {{ html: string, toc: { id: string, t: string, d: number }[], text: { id: string, h: string, t: string }[] }} */
export function render(md, resolve) {
  const anchor = slugger(), toc = [], text = [{ id: "", h: "", t: "" }];
  const m = new Marked({ gfm: true });
  m.use({
    renderer: {
      heading({ tokens, depth }) {
        const inner = this.parser.parseInline(tokens), t = plain(inner), id = anchor(t), d = Math.max(2, depth);
        toc.push({ id, t, d }); text.push({ id, h: t, t: "" });
        return `<h${d} id="${esc(id)}">${inner.replace(/<\/?a\b[^>]*>/g, "")}<a class="wk-a" href="#${esc(id)}" aria-label="link to this section">#</a></h${d}>\n`;
      },
      code({ text: code, lang }) {
        const l = (lang ?? "").split(/[\s,{]/)[0];
        text.at(-1).t += ` ${code.replace(/\s+/g, " ")}`;
        return `<div class="wk-c"${l ? ` data-l="${esc(l)}"` : ""}><pre tabindex="0"><code>${colour(code, l)}</code></pre></div>\n`;
      },
      link({ href, tokens }) {
        const to = resolve(href), inner = /^https:\/\/github\.com\/user-attachments\//.test(tokens[0]?.raw ?? "") ? "watch the recording on GitHub" : this.parser.parseInline(tokens);
        return to ? `<a href="${esc(to.href)}"${/^https?:/.test(to.href) ? ' class="ext"' : ""}>${inner}</a>` : inner;
      },
      image: ({ text: alt }) => (alt ? `<span class="wk-i">picture: ${esc(alt)}</span>` : ""),
      html: ({ text: t }) => html(t),
      table(t) {
        const cell = (c, tag, head) => `<${tag}${tag === "th" ? ` scope="${head}"` : ""}${c.align ? ` class="${c.align[0]}"` : ""}>${this.parser.parseInline(c.tokens)}</${tag}>`;
        // a header row with nothing in it is a table that is only laid out as one
        const bare = t.header.every((c) => !c.text.trim());
        return `<div class="wk-t" tabindex="0" role="group" aria-label="table"><table>${bare ? "" : `<thead><tr>${t.header.map((c) => (c.text.trim() ? cell(c, "th", "col") : "<td></td>")).join("")}</tr></thead>`}<tbody>${t.rows.map((r) => `<tr>${r.map((c, k) => cell(c, k || !c.text.trim() ? "td" : "th", "row")).join("")}</tr>`).join("")}</tbody></table></div>\n`;
      },
      blockquote({ tokens }) {
        const inner = this.parser.parse(tokens), k = /^<p>\[!(\w+)\]\s*(?:<br>)?/.exec(inner);
        return k ? `<aside class="wk-n ${k[1].toLowerCase()}"><b>${k[1].toLowerCase()}</b>${inner.replace(k[0], "<p>")}</aside>\n` : `<blockquote>${inner}</blockquote>\n`;
      },
      checkbox: ({ checked }) => `<i class="wk-x${checked ? " on" : ""}" role="img" aria-label="${checked ? "done" : "open"}"></i> `,
    },
  });
  let out = "";
  for (const t of m.lexer(md)) {
    const h = m.parser([t]);
    if (t.type !== "heading" && t.type !== "code") text.at(-1).t += ` ${plain(h.replace(/<\/(td|th|li|p)>/g, " "))}`;
    out += h;
  }
  return { html: out.replace(/<p>\s*<\/p>\n?/g, ""), toc, text: text.map((x) => ({ ...x, t: x.t.replace(/\s+/g, " ").trim() })).filter((x) => x.t || x.h) };
}
