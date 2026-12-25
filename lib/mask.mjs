// What the site never prints from the repository it mirrors: local paths, addresses, credentials and
// key material, and the names of projects it no longer covers. Shared by the build scripts
// (scripts/snapshot.mjs, scripts/facts.mjs) and by the commit viewer (app/api/commit).

import BRAND from "./data/brand.json" with { type: "json" };
import { gone } from "./names.mjs";

const REDACT = /[A-Za-z]:[\\/]Users[\\/]|id_ed25519|\/home\/[a-z]+\//;
/** @type {[RegExp, string][]} */
const MASKS = [
  [/[A-Za-z0-9._%+-]+@[A-Za-z0-9-]+(\.[A-Za-z0-9-]+)*\.[A-Za-z]{2,}/g, "[email hidden]"],
  [/\b(?!(?:127|0|255)\.)(?:\d{1,3}\.){3}\d{1,3}\b/g, "x.x.x.x"],
  [/\b(?:ghp_|gho_|github_pat_|glpat-|xox[abp]-|AKIA|sk-)[A-Za-z0-9_-]{8,}/g, "[token hidden]"],
  [/\b(?:ssh-(?:ed25519|rsa|dss)|ecdsa-sha2-\S+) AAAA\S+/g, "[public key hidden]"],
  [/((?:password|passwd|secret|token|api[_-]?key)\s*[:=]\s*)\S+/gi, "$1[hidden]"],
];
const SECRETLINE = /BEGIN [A-Z ]*PRIVATE KEY|^untrusted comment:|^RW[A-Za-z0-9+/]{40,}/;

/** names a preview or a diff may not carry: the file is then named and linked, not shown */
export const FORMER = new RegExp(gone(["xc" + "y(?!\\.cx|cx)", "syn" + "dr", "yar" + "ro", "aer" + "yn"], BRAND).join("|"), "i");
/** names a sentence on a page may not carry: parts that were retired, and the desktops of others */
export const RETIRED = new RegExp([FORMER.source, "quick" + "shell", "hypr" + "land", "\\bni" + "ri\\b", "\\bman" + "go\\b", "noc" + "talia", "cael" + "estia", "prem" + "ier", "main" + "stream"].join("|"), "i");

/** @param {string} line */
export const mask = (line) => MASKS.reduce((t, [re, to]) => t.replace(re, to), line);
/** @param {string} line */
export const clean = (line) => (REDACT.test(line) ? "[redacted: local machine path]" : SECRETLINE.test(line) ? "[redacted: key material]" : mask(line));
