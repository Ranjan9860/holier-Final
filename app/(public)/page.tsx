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
import { copy, count, getPage, getPageFeed, link } from "@/lib/cms";
import Hero from "./components/Home/Hero";
import Edit from "./components/Home/Edit";
import CampaignBanner from "./components/Home/CampaignBanner";
import Benefits from "./components/Home/Benefits";
import {
  getCatalogFilters,
  getProducts,
  getSaleProducts,
} from "@/lib/api/products";

/** Title and description come from the CMS home page (same feed as sitemap.xml); the root layout's values are the fallback. */
export async function generateMetadata(): Promise<Metadata> {
  const home = (await getPageFeed())?.find((page) => page.slug === "/");
  const title = home?.title || undefined;
  const description = home?.description || undefined;
  return {
    ...(title && { title: { absolute: title } }),
    ...(description && { description }),
    alternates: { canonical: "/" },
    openGraph: { type: "website", url: "/", siteName: "Holier", ...(title && { title }), ...(description && { description }) },
  };
}

/*
  Homepage rhythm — editorial and commerce alternate so no two product grids sit back to back:
  film hero → collections → split edit (film + 2×2 products) → cinematic banner →
  new arrivals grid → sale (when active) → benefits (film + promises)
*/
export default async function Home() {
  const cms = await getPage("/");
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
