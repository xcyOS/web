import type { MetadataRoute } from "next";

export default function sitemap(): MetadataRoute.Sitemap {
  return [{ url: "https://os.xcy.cx/", changeFrequency: "weekly", priority: 1 }];
}
