import type { MetadataRoute } from "next";
import { loadContent } from "@/lib/content";
import { site } from "@/lib/site";

export default function sitemap(): MetadataRoute.Sitemap {
    return [
        { url: site.url, changeFrequency: "weekly", priority: 1 },
        ...loadContent().docs.map((d) => ({
            url: `${site.url}${d.url}`,
            changeFrequency: "monthly" as const,
            priority: 0.7,
        })),
    ];
}
