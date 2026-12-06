import { NEW_ARRIVALS_SORT } from "@/constants/catalog";
import { CATALOG_PAGE_SIZE } from "@/constants/pagination";
import Catalog from "../components/Catalog/Catalog";
import CategoryBanner from "../components/Catalog/CategoryBanner";
import { getCatalogFilters, getProducts, parseProductQuery } from "@/lib/api/products";
import { cmsMetadata } from "@/lib/cms-metadata";

export const generateMetadata = () => cmsMetadata("/new-arrivals");

export default async function NewArrivalsPage({ searchParams }: PageProps<"/new-arrivals">) {
  const query = { sort: NEW_ARRIVALS_SORT, ...parseProductQuery(await searchParams) };
  const [{ products, meta }, filters] = await Promise.all([
    getProducts({ ...query, per_page: String(CATALOG_PAGE_SIZE) }),
    getCatalogFilters(),
  ]);

  return (
    <Catalog
      banner={<CategoryBanner slug="new-arrivals" eyebrow="Just in" title="New Arrivals" description="The latest additions to the collection, newest first." />}
      title="New Arrivals"
      description="The latest products added to the catalog, newest first."
      products={products}
      meta={meta}
      query={query}
      basePath="/new-arrivals"
      {...filters}
    />
  );
}
