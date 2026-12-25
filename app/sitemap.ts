import type { MetadataRoute } from "next";
import { PAGES } from "@/lib/pages";
import { articles } from "@/lib/wiki";

export default function sitemap(): MetadataRoute.Sitemap {
  const at = (path: string, priority: number) => ({ url: `https://os.xcy.cx${path}`, changeFrequency: "daily" as const, priority });
  return [at("/", 1), ...PAGES.map((p) => at(p.path, p.group === "get" || p.group === "code" ? 0.9 : 0.7)), ...articles.map((a) => at(`/wiki/${a.slug}`, a.kind === "decision" ? 0.3 : 0.6))];
}
