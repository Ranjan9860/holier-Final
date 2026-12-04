import "server-only";
import { getNavigation, getProducts } from "@/lib/api/products";
import { categoryPath } from "@/lib/catalog";
import { getPageFeed } from "@/lib/cms";
import { MAX_PAGE_SIZE } from "@/constants/pagination";

/** Static storefront routes that are public and indexable. */
const STATIC_PATHS = ["/shop", "/new-arrivals", "/sale", "/categories"];
// ponytail: stops at 50 pages (5,000 products); split into generateSitemaps() past that.
const MAX_PRODUCT_PAGES = 50;

export type SitemapEntry = { path: string; title: string; description?: string | null; lastModified?: Date };

async function allProducts(): Promise<SitemapEntry[]> {
  const entries: SitemapEntry[] = [];
  for (let page = 1; page <= MAX_PRODUCT_PAGES; page++) {
    const result = await getProducts({ page: String(page), per_page: String(MAX_PAGE_SIZE) }).catch(() => null);
    if (!result) break;
    for (const product of result.products) {
      if (product.seo?.allowSearchEngine === false) continue;
      entries.push({ path: `/product/${encodeURIComponent(product.slug || product.id)}`, title: product.title });
    }
    if (page >= (result.meta?.last_page ?? 1)) break;
  }
  return entries;
}

/** Every indexable public URL: the CMS home page, fixed routes, categories and products. */
export async function getSitemapEntries(): Promise<{ pages: SitemapEntry[]; categories: SitemapEntry[]; products: SitemapEntry[] }> {
  const [feed, nav, products] = await Promise.all([getPageFeed(), getNavigation(), allProducts()]);
  const home = feed?.find((page) => page.slug === "/");
  return {
    pages: [
      { path: "/", title: home?.title || "Home", description: home?.description, lastModified: home ? new Date(home.updated_at) : undefined },
      ...STATIC_PATHS.map((path) => ({ path, title: path.slice(1).replace("-", " ") })),
    ],
    categories: nav.categories.map((category) => ({ path: categoryPath(category), title: category.category_name, description: category.description })),
    products,
  };
}
