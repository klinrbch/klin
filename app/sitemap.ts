import type { MetadataRoute } from "next";
import { siteUrl } from "@/lib/site";

export default function sitemap(): MetadataRoute.Sitemap {
  const pages: [string, number, MetadataRoute.Sitemap[number]["changeFrequency"]][] = [
    ["", 1, "hourly"], ["/compose", 0.9, "hourly"], ["/market", 0.9, "hourly"], ["/radar", 0.8, "hourly"],
    ["/open-calls", 0.7, "hourly"], ["/providers", 0.7, "daily"], ["/token", 0.5, "weekly"], ["/docs", 0.5, "monthly"],
    ["/terms", 0.2, "yearly"], ["/privacy", 0.2, "yearly"],
  ];
  return pages.map(([path, priority, changeFrequency]) => ({ url: `${siteUrl}${path}`, changeFrequency, priority }));
}
