import type { Metadata } from "next";
import { pageAt } from "./pages";

/** title, description, canonical address and sharing card of a section page */
export function metaOf(path: string): Metadata {
  const p = pageAt(path), title = `${p.name} · xcyOS`;
  return { title, description: p.lead, alternates: { canonical: path }, openGraph: { title, description: p.lead, url: path, siteName: "xcyOS", type: "website", images: [{ url: "/og.jpg", width: 1200, height: 630 }] } };
}
