"use server";

import { NEW_ARRIVALS_SORT } from "@/constants/catalog";
import { getProducts } from "@/lib/api/products";
import type { Product } from "@/types/product";

export type SearchPreview = {
  id: string;
  href: string;
  title: string;
  image: string;
  price: number;
  priceMax?: number;
  oldPrice?: number;
};

const LIMIT = 6;

const toPreview = (product: Product): SearchPreview => ({
  id: product.id,
  href: `/product/${product.slug || product.id}`,
  title: product.title,
  image: product.image,
  price: product.price,
  priceMax: product.priceMax,
  oldPrice: product.oldPrice,
});

/** Newest products when `q` is empty, otherwise the top matches for `q`. */
export async function searchPreview(q: string): Promise<SearchPreview[]> {
  const term = q.trim().slice(0, 80);
  try {
    const { products } = await getProducts({
      sort: NEW_ARRIVALS_SORT,
      per_page: String(LIMIT),
      ...(term ? { q: term } : {}),
    });
    return products.map(toPreview);
  } catch {
    return [];
  }
}

/** Newest products for each given category id — used for the empty-search collection rows. */
export async function collectionPreviews(categoryIds: string[]): Promise<Record<string, SearchPreview[]>> {
  const entries = await Promise.all(
    categoryIds.slice(0, 2).map(async (id) => {
      try {
        const { products } = await getProducts({ sort: NEW_ARRIVALS_SORT, per_page: String(LIMIT), category_id: id });
        return [id, products.map(toPreview)] as const;
      } catch {
        return [id, [] as SearchPreview[]] as const;
      }
    }),
  );
  return Object.fromEntries(entries);
}
