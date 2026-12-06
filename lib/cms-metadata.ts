import type { Metadata } from "next";
import { getPageSeo } from "@/lib/cms";

const set = <T extends object>(o: T) => Object.fromEntries(Object.entries(o).filter(([, v]) => v)) as T;

/** Metadata from the CMS page `slug`'s `seo` object. Anything the CMS leaves empty (or the whole page, if missing) falls back to `fallback`. */
export async function cmsMetadata(slug: string, fallback: Metadata = {}): Promise<Metadata> {
  const seo = await getPageSeo(slug);
  if (!seo) return { ...fallback, alternates: { canonical: slug } };
  const og = seo.open_graph;
  const tw = seo.twitter;
  const url = seo.canonical || slug;
  return {
    ...fallback,
    ...(seo.title && { title: { absolute: seo.title } }),
    ...(seo.description && { description: seo.description }),
    alternates: { canonical: url },
    ...(seo.noindex && { robots: { index: false, follow: false } }),
    openGraph: set({
      type: "website",
      url,
      siteName: "Holier",
      title: og?.title || seo.title || undefined,
      description: og?.description || seo.description || undefined,
      images: og?.image ? [og.image] : undefined,
    }),
    twitter: set({
      card: (tw?.card as "summary_large_image" | "summary") || "summary_large_image",
      title: tw?.title || seo.title || undefined,
      description: tw?.description || seo.description || undefined,
      images: tw?.image ? [tw.image] : undefined,
      site: tw?.site || undefined,
    }),
  };
}
