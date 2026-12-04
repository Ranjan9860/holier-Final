import "server-only";
import { isDemoMode } from "@/lib/demo/backend";

const baseUrl = process.env.BACKEND_API_URL?.replace(/\/$/, "");
const token = process.env.STOREFRONT_TOKEN;

export type CmsLink = { label: string; url: string };
export type CmsImage = { url: string; alt: string };
export type CmsVideo = { url: string; poster: string; title: string; source: string };
export type CmsFields = Record<string, unknown>;
/** Blocks keyed by their stable block key; fields keyed by their stable field key. */
export type CmsBlocks = Record<string, CmsFields>;

/** Cache lifetime is a safety net only; the CMS webhook (app/api/revalidate) purges by tag on every save. */
const SAFETY_REVALIDATE_SECONDS = 3600;

async function cmsFetch<T>(path: string, tag: string): Promise<T | null> {
  if (isDemoMode() || !baseUrl || !token) return null;
  try {
    const response = await fetch(`${baseUrl}/cms/${path}`, {
      headers: { Accept: "application/json", "X-Storefront-Token": token },
      next: { tags: [tag], revalidate: SAFETY_REVALIDATE_SECONDS },
      signal: AbortSignal.timeout(10_000),
    });
    if (!response.ok) return null;
    return ((await response.json()) as { data: T }).data;
  } catch {
    return null;
  }
}

async function cmsBlocks(path: string, tag: string): Promise<CmsBlocks | null> {
  const data = await cmsFetch<{ blocks: Array<{ key: string; fields: CmsFields }> }>(path, tag);
  return data && Object.fromEntries(data.blocks.map((block) => [block.key, block.fields]));
}

export type CmsPageSummary = { slug: string; title: string; description: string | null; noindex: boolean; updated_at: string };

/** Lightweight page feed for sitemap.xml and llms.txt. The webhook sends the `sitemap` and `llms` tags when pages change. */
export const getPageFeed = async () => (await cmsFetch<CmsPageSummary[]>("pages", "sitemap"))?.filter((page) => !page.noindex) ?? null;

export type CmsRedirect = { from: string; to: string; status: 301 | 302 };

/** Active redirect rules, tagged `redirects` so the webhook's `redirects.updated` purges them. */
export const getRedirects = () => cmsFetch<CmsRedirect[]>("redirects", "redirects");

export type CmsSeo = {
  title?: string | null;
  description?: string | null;
  canonical?: string | null;
  noindex?: boolean;
  open_graph?: { title?: string | null; description?: string | null; image?: string | null; type?: string | null } | null;
  twitter?: { card?: string | null; title?: string | null; description?: string | null; image?: string | null; site?: string | null } | null;
  json_ld?: Record<string, unknown> | Record<string, unknown>[] | null;
};

/** A page's SEO block. Same URL and tag as getPage, so Next dedupes it into one backend call. */
export const getPageSeo = async (slug = "/") =>
  (await cmsFetch<{ seo: CmsSeo | null }>(`page?slug=${encodeURIComponent(slug)}`, `page:${slug}`))?.seo ?? null;

/** A shared group (header, footer, social, contact). Null when the CMS is unreachable, so callers keep their fallback copy. */
export const getGlobal = (key: string) => cmsBlocks(`globals/${encodeURIComponent(key)}`, `global:${key}`);

/** One page's blocks. The tag matches what the webhook sends: `page:<slug>`. */
export const getPage = (slug = "/") => cmsBlocks(`page?slug=${encodeURIComponent(slug)}`, `page:${slug}`);

export const text = (value: unknown): string => (typeof value === "string" ? value.trim() : "");
export const link = (value: unknown): CmsLink | null => {
  const v = value as Partial<CmsLink> | null;
  return v && typeof v.url === "string" && v.url ? { label: text(v.label), url: v.url } : null;
};
export const image = (value: unknown): CmsImage | null => {
  const v = value as Partial<CmsImage> | null;
  return v && typeof v.url === "string" && v.url ? { url: v.url, alt: text(v.alt) } : null;
};
export const video = (value: unknown): CmsVideo | null => {
  const v = value as Partial<CmsVideo> | null;
  return v && typeof v.url === "string" && v.url
    ? { url: v.url, poster: text(v.poster), title: text(v.title), source: text(v.source) }
    : null;
};
export const list = <T = CmsFields>(value: unknown): T[] => (Array.isArray(value) ? (value as T[]) : []);
export const count = (value: unknown, fallback: number): number =>
  typeof value === "number" && value > 0 ? value : fallback;

/** A text field from a block, or the built-in copy when the CMS (or the block) is unavailable. An emptied field stays empty. */
export const copy = (fields: CmsFields | undefined, key: string, fallback: string): string =>
  fields ? text(fields[key]) : fallback;
