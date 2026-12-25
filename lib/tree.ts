// Links to a file or a folder of the tree, for the pages. A part that runs in the browser takes lib/links.ts: this
// one carries the list of documents.
import "server-only";
import { DOCS } from "@/scripts/wiki/docs.mjs";
import { SOURCE, origin } from "./brand.mjs";
import { BRANCH, OPEN, REPO, type Href } from "./links";
import { shownDoc } from "./shown.mjs";

const slugs = new Map(DOCS.filter(([slug]) => shownDoc(slug)).map(([slug, , path]) => [path, slug]));
const doc = (path: string): Href => { const slug = slugs.get(path); return slug ? `/wiki/${slug}` : path === "docs/DECISIONS.md" ? "/wiki/categories#decisions" : undefined; };
/** a folder of the tree on main */
export const tree = (path = ""): Href => (!path ? REPO : OPEN ? `${SOURCE}/tree/${BRANCH}/${origin(path)}` : doc(`${path}/README.md`));
/** a file of the tree on main, optionally at a line */
export const blob = (path: string, line?: number): Href => (OPEN ? `${SOURCE}/blob/${BRANCH}/${origin(path)}${line ? `#L${line}` : ""}` : doc(path));
