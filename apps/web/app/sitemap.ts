import type { MetadataRoute } from "next";
import { absolute } from "@/lib/site";

export default function sitemap(): MetadataRoute.Sitemap {
  const lastModified = new Date();
  return [
    { url: absolute("/"), lastModified, changeFrequency: "weekly", priority: 1 },
    { url: absolute("/demo"), lastModified, changeFrequency: "weekly", priority: 0.9 },
    { url: absolute("/index.md"), lastModified, changeFrequency: "weekly", priority: 0.8 },
    { url: absolute("/llms.txt"), lastModified, changeFrequency: "weekly", priority: 0.6 },
  ];
}
