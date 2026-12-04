import type { MetadataRoute } from "next";
import { allowIndexing } from "@/lib/indexing";
import { siteUrl } from "@/lib/site";

// Read the environment per request so one build can be promoted between environments.
export const dynamic = "force-dynamic";

export default function robots(): MetadataRoute.Robots {
  if (!allowIndexing()) return { rules: { userAgent: "*", disallow: "/" } };
  const origin = siteUrl();
  return {
    rules: { userAgent: "*", allow: "/", disallow: "/api/" },
    ...(origin && { sitemap: `${origin}/sitemap.xml`, host: origin }),
  };
}
