import {
  HOME_CATEGORY_LIMIT,
  HOME_EDIT_LIMIT,
  HOME_NEW_ARRIVALS_LIMIT,
  NEW_ARRIVALS_SORT,
} from "@/constants/catalog";
import {
  CategoryGrid,
  ProductSection,
  SaleSection,
  Section,
} from "./components/Home/HomeSections";
import type { Metadata } from "next";
import { copy, count, getPage, getPageSeo, link } from "@/lib/cms";
import Hero from "./components/Home/Hero";
import Edit from "./components/Home/Edit";
import CampaignBanner from "./components/Home/CampaignBanner";
import Benefits from "./components/Home/Benefits";
import {
  getCatalogFilters,
  getProducts,
  getSaleProducts,
} from "@/lib/api/products";

/** Everything here comes from the CMS page's `seo` object; the root layout's values are the fallback. */
export async function generateMetadata(): Promise<Metadata> {
  const seo = await getPageSeo();
  if (!seo) return { alternates: { canonical: "/" } };
  const og = seo.open_graph;
  const tw = seo.twitter;
  const set = <T extends object>(o: T) => Object.fromEntries(Object.entries(o).filter(([, v]) => v)) as T;
  return {
    ...(seo.title && { title: { absolute: seo.title } }),
    ...(seo.description && { description: seo.description }),
    alternates: { canonical: seo.canonical || "/" },
    ...(seo.noindex && { robots: { index: false, follow: false } }),
    openGraph: set({
      type: "website",
      url: seo.canonical || "/",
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

/*
  Homepage rhythm — editorial and commerce alternate so no two product grids sit back to back:
  film hero → collections → split edit (film + 2×2 products) → cinematic banner →
  new arrivals grid → sale (when active) → benefits (film + promises)
*/
export default async function Home() {
  const [cms, seo] = await Promise.all([getPage("/"), getPageSeo()]);
  const jsonLd = seo?.json_ld;
  const editLimit = count(cms?.new_edit?.how_many, HOME_EDIT_LIMIT);
  const arrivalsLimit = count(cms?.new_arrivals?.how_many, HOME_NEW_ARRIVALS_LIMIT);
  const categoryLimit = count(cms?.collections?.how_many, HOME_CATEGORY_LIMIT);
  const collectionsLink = link(cms?.collections?.link);
  const arrivalsLink = link(cms?.new_arrivals?.link);

  const [{ products }, { categories }, saleProducts] = await Promise.all([
    getProducts({
      sort: NEW_ARRIVALS_SORT,
      per_page: String(editLimit + arrivalsLimit),
    }),
    getCatalogFilters(),
    getSaleProducts().catch(() => []),
  ]);

  // The edit features the newest few; the grid below continues with the rest, with no repeats.
  const edit = products.slice(0, editLimit);
  const arrivals = products.slice(editLimit, editLimit + arrivalsLimit);

  return (
    <main>
      {jsonLd && (
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }} />
      )}
      <Hero content={cms?.hero} />

      {categories.length > 0 && (
        <Section
          title={copy(cms?.collections, "heading", "Shop by collection")}
          eyebrow={copy(cms?.collections, "eyebrow", "Collections")}
          link={collectionsLink?.url ?? "/categories"}
          linkLabel={collectionsLink?.label || "All collections"}
        >
          <CategoryGrid categories={categories} limit={categoryLimit} />
        </Section>
      )}

      <Edit products={edit} content={cms?.new_edit} />

      <CampaignBanner content={cms?.campaign_banner} />

      <ProductSection
        title={copy(cms?.new_arrivals, "heading", "New arrivals")}
        eyebrow={copy(cms?.new_arrivals, "eyebrow", "Just in")}
        markNew
        products={arrivals}
        link={arrivalsLink?.url ?? "/new-arrivals"}
        linkLabel={arrivalsLink?.label || "All new arrivals"}
      />

      <SaleSection products={saleProducts} />

      <Benefits content={cms?.our_promise} />
    </main>
  );
}
