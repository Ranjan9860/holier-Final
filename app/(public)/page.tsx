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
import Hero from "./components/Home/Hero";
import Edit from "./components/Home/Edit";
import CampaignBanner from "./components/Home/CampaignBanner";
import Benefits from "./components/Home/Benefits";
import {
  getCatalogFilters,
  getProducts,
  getSaleProducts,
} from "@/lib/api/products";

/*
  Homepage rhythm — editorial and commerce alternate so no two product grids sit back to back:
  film hero → collections → split edit (film + 2×2 products) → cinematic banner →
  new arrivals grid → sale (when active) → benefits (film + promises)
*/
export default async function Home() {
  const [{ products }, { categories }, saleProducts] = await Promise.all([
    getProducts({
      sort: NEW_ARRIVALS_SORT,
      per_page: String(HOME_EDIT_LIMIT + HOME_NEW_ARRIVALS_LIMIT),
    }),
    getCatalogFilters(),
    getSaleProducts().catch(() => []),
  ]);

  // The edit features the newest few; the grid below continues with the rest, with no repeats.
  const edit = products.slice(0, HOME_EDIT_LIMIT);
  const arrivals = products.slice(
    HOME_EDIT_LIMIT,
    HOME_EDIT_LIMIT + HOME_NEW_ARRIVALS_LIMIT,
  );

  return (
    <main>
      <Hero />

      {categories.length > 0 && (
        <Section
          title="Shop by collection"
          eyebrow="Collections"
          link="/categories"
          linkLabel="All collections"
        >
          <CategoryGrid categories={categories} limit={HOME_CATEGORY_LIMIT} />
        </Section>
      )}

      <Edit products={edit} />

      <CampaignBanner />

      <ProductSection
        title="New arrivals"
        eyebrow="Just in"
        markNew
        products={arrivals}
        link="/new-arrivals"
        linkLabel="All new arrivals"
      />

      <SaleSection products={saleProducts} />

      <Benefits />
    </main>
  );
}
