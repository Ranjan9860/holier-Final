import type { MetadataRoute } from "next";
import { allowIndexing } from "@/lib/indexing";
import { siteUrl } from "@/lib/site";
import { getSitemapEntries } from "@/lib/sitemap-data";

// Read the environment per request so one build can be promoted between environments.
export const dynamic = "force-dynamic";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const origin = siteUrl();
  if (!origin || !allowIndexing()) return [];
  const { pages, categories, products } = await getSitemapEntries();
  return [...pages, ...categories, ...products].map(({ path, lastModified }) => ({
    url: `${origin}${path === "/" ? "" : path}`,
    lastModified,
  }));
}
