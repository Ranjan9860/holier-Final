import { serverFetch as apiGet } from "@/utils/api";
import ENDPOINT from "@/services/endpoints";
import { CATALOG_PAGE_SIZE, MAX_PAGE_SIZE } from "@/constants/pagination";
import { mapProduct, mapReview } from "./mappers";
import type {
  ApiCategory,
  ApiFlashSaleItem,
  ApiItem,
  ApiMeta,
  ApiPage,
  ApiProduct,
  ApiReview,
  ApiVariant,
} from "@/types/api";
import {
  filterProducts,
  hasLocalFilters,
  rollupCategoryCounts,
  visibleCategories,
  type ProductQuery,
} from "@/lib/catalog";
import type { Product } from "@/types/product";

export { parseProductQuery, type ProductQuery } from "@/lib/catalog";

const backendKeys = [
  "q",
  "category_id",
  "include_descendants",
  "brand_id",
  "sort",
  "page",
  "per_page",
] as const;

function productsPath(query: ProductQuery): string {
  return ENDPOINT.PRODUCTS.LIST(
    Object.fromEntries(backendKeys.map((key) => [key, query[key]])),
  );
}

export async function getProducts(query: ProductQuery = {}) {
  if (!hasLocalFilters(query)) {
    const response = await apiGet<ApiPage<ApiProduct>>(productsPath(query));
    return {
      products: response.data.map((product) => mapProduct(product)),
      meta: response.meta,
    };
  }

  // ponytail: price and availability are filtered over the first 100 matches (the API's
  // per_page ceiling) because the backend exposes neither filter; move them into the API
  // query once it supports them.
  const perPage = Number(query.per_page) || CATALOG_PAGE_SIZE;
  const page = Math.max(1, Number(query.page) || 1);
  const response = await apiGet<ApiPage<ApiProduct>>(
    productsPath({ ...query, page: undefined, per_page: String(MAX_PAGE_SIZE) }),
  );
  const filtered = filterProducts(
    response.data.map((product) => mapProduct(product)),
    query,
  );
  const meta: ApiMeta = {
    current_page: page,
    last_page: Math.max(1, Math.ceil(filtered.length / perPage)),
    per_page: perPage,
    total: filtered.length,
  };
  return {
    products: filtered.slice((page - 1) * perPage, page * perPage),
    meta,
  };
}

export async function getProduct(id: string) {
  const { data } = await apiGet<ApiItem<ApiProduct>>(
    ENDPOINT.PRODUCTS.DETAIL(id),
  );
  const [variants, reviews] = await Promise.all([
    data.has_variants
      ? apiGet<ApiItem<ApiVariant[]>>(
          ENDPOINT.PRODUCTS.VARIANTS(data.id),
        ).then((result) => result.data)
      : Promise.resolve([]),
    apiGet<ApiPage<ApiReview>>(
      ENDPOINT.PRODUCTS.REVIEWS(data.id),
    ).then((result) => result.data.map(mapReview)),
  ]);
  return mapProduct(data, variants, reviews);
}

export async function getCatalogFilters() {
  const categories = await apiGet<ApiPage<ApiCategory>>(
    ENDPOINT.PRODUCTS.CATEGORIES({ per_page: MAX_PAGE_SIZE }),
  );
  return {
    categories: rollupCategoryCounts(visibleCategories(categories.data)),
  };
}

export async function getSaleProducts(): Promise<Product[]> {
  const response = await apiGet<ApiPage<ApiFlashSaleItem>>(
    ENDPOINT.FLASH_SALES.ACTIVE({ per_page: 50 }),
  );
  return response.data.map((item) =>
    mapProduct(
      {
        ...item.product,
        price: {
          selling_price_with_tax: item.selling_price_with_tax,
          marked_price_with_tax: item.selling_price_with_tax,
          effective_selling_price_with_tax:
            item.effective_selling_price_with_tax,
        },
        stock_status: item.stock_status,
      },
      item.variant ? [item.variant] : [],
      [],
      item.flash_sale && {
        name: item.flash_sale.name,
        endsAt:
          item.flash_sale.sale_date && item.flash_sale.end_time
            ? `${item.flash_sale.sale_date.slice(0, 10)}T${item.flash_sale.end_time}`
            : undefined,
        variantId: item.variant?.id,
        percentOff:
          item.selling_price_with_tax > 0
            ? Math.round(
                ((item.selling_price_with_tax -
                  item.effective_selling_price_with_tax) /
                  item.selling_price_with_tax) *
                  100,
              )
            : 0,
      },
    ),
  );
}

/** Header navigation data. Never throws: the storefront still renders without it. */
export async function getNavigation() {
  const [categories, sale] = await Promise.all([
    apiGet<ApiPage<ApiCategory>>(ENDPOINT.PRODUCTS.CATEGORIES({ per_page: MAX_PAGE_SIZE }))
      .then((response) => rollupCategoryCounts(visibleCategories(response.data)))
      .catch(() => [] as ApiCategory[]),
    apiGet<ApiPage<ApiFlashSaleItem>>(ENDPOINT.FLASH_SALES.ACTIVE({ per_page: 1 }))
      .then((response) => (response.meta?.total ?? response.data.length) > 0)
      .catch(() => false),
  ]);
  return { categories, hasSale: sale };
}
