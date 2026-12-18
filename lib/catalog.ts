import type { Product } from "@/types/product";
import type { ApiCategory } from "@/types/api";

export function categorySlug(category: ApiCategory): string {
  return category.category_slug || category.category_name.toLowerCase().trim().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
}

export function categoryPath(category: ApiCategory): string {
  return `/shop/category/${encodeURIComponent(categorySlug(category))}`;
}

export type CategoryNode = ApiCategory & { children: CategoryNode[] };

function wouldCreateCycle(nodes: Map<string, CategoryNode>, node: CategoryNode, parent: CategoryNode): boolean {
  const seen = new Set<string>();
  let current: CategoryNode | undefined = parent;
  while (current && !seen.has(current.id)) {
    if (current.id === node.id) return true;
    seen.add(current.id);
    current = current.parent_category_id ? nodes.get(current.parent_category_id) : undefined;
  }
  return false;
}

/** Groups a flat category list into parent → child nodes. Orphans and cycles stay roots. */
export function buildCategoryTree(categories: ApiCategory[]): CategoryNode[] {
  const nodes = new Map(categories.map((category) => [category.id, { ...category, children: [] as CategoryNode[] }]));
  const roots: CategoryNode[] = [];

  for (const node of nodes.values()) {
    const parent = node.parent_category_id ? nodes.get(node.parent_category_id) : undefined;
    if (!parent || parent.id === node.id || wouldCreateCycle(nodes, node, parent)) {
      roots.push(node);
    } else {
      parent.children.push(node);
    }
  }

  return roots;
}

/** Root-first parent chain for a category, excluding the category itself. */
export function categoryAncestors(categories: ApiCategory[], id: string): ApiCategory[] {
  const byId = new Map(categories.map((category) => [category.id, category]));
  const chain: ApiCategory[] = [];
  const seen = new Set([id]);
  let current = byId.get(id)?.parent_category_id ? byId.get(byId.get(id)!.parent_category_id!) : undefined;

  while (current && !seen.has(current.id)) {
    chain.unshift(current);
    seen.add(current.id);
    current = current.parent_category_id ? byId.get(current.parent_category_id) : undefined;
  }

  return chain;
}

export function categoryChildren(categories: ApiCategory[], id: string): ApiCategory[] {
  return categories.filter((category) => category.parent_category_id === id);
}

/** Adds every descendant's product count to its ancestors so parent filters show the real total. */
export function rollupCategoryCounts(categories: ApiCategory[]): ApiCategory[] {
  const byId = new Map(categories.map((category) => [category.id, category]));
  const childIds = new Map<string, string[]>();
  for (const category of categories) {
    if (!category.parent_category_id) continue;
    const siblings = childIds.get(category.parent_category_id) ?? [];
    siblings.push(category.id);
    childIds.set(category.parent_category_id, siblings);
  }

  const totals = new Map<string, number>();
  const visiting = new Set<string>();
  const total = (id: string): number => {
    const cached = totals.get(id);
    if (cached !== undefined) return cached;
    if (visiting.has(id)) return 0;

    visiting.add(id);
    let sum = byId.get(id)?.product_count ?? 0;
    for (const childId of childIds.get(id) ?? []) sum += total(childId);
    visiting.delete(id);
    totals.set(id, sum);
    return sum;
  };

  return categories.map((category) => ({ ...category, product_count: total(category.id) }));
}

/** Every category below the given one, breadth-first, excluding the category itself. */
export function categoryDescendants(categories: ApiCategory[], id: string): ApiCategory[] {
  const byParent = new Map<string, ApiCategory[]>();
  for (const category of categories) {
    if (!category.parent_category_id) continue;
    const siblings = byParent.get(category.parent_category_id) ?? [];
    siblings.push(category);
    byParent.set(category.parent_category_id, siblings);
  }

  const descendants: ApiCategory[] = [];
  const queue = [...(byParent.get(id) ?? [])];
  const seen = new Set([id]);
  for (let index = 0; index < queue.length; index++) {
    const category = queue[index];
    if (seen.has(category.id)) continue;
    seen.add(category.id);
    descendants.push(category);
    queue.push(...(byParent.get(category.id) ?? []));
  }

  return descendants;
}

/**
 * Drops empty categories while keeping the parents needed to reach a non-empty child.
 * Without this a parent with no direct products would disappear and its children would surface as roots.
 */
export function visibleCategories(categories: ApiCategory[]): ApiCategory[] {
  const byId = new Map(categories.map((category) => [category.id, category]));
  const visible = new Set(
    categories.filter((category) => (category.product_count ?? 0) !== 0).map((category) => category.id),
  );

  for (const id of Array.from(visible)) {
    const seen = new Set<string>([id]);
    let parentId = byId.get(id)?.parent_category_id;
    while (parentId && !seen.has(parentId)) {
      seen.add(parentId);
      if (!byId.has(parentId)) break;
      visible.add(parentId);
      parentId = byId.get(parentId)?.parent_category_id;
    }
  }

  return categories.filter((category) => visible.has(category.id));
}

export type ProductQuery = {
  q?: string;
  category_id?: string;
  /** "1" also matches products in the category's sub-categories. */
  include_descendants?: string;
  brand_id?: string;
  sort?: string;
  page?: string;
  per_page?: string;
  // The backend has no price or availability filters yet, so these are applied here.
  min_price?: string;
  max_price?: string;
  availability?: string;
};

/** Keeps only the string search params the catalog understands. */
export function parseProductQuery(raw: Record<string, string | string[] | undefined>): ProductQuery {
  return Object.fromEntries(
    Object.entries(raw).flatMap(([key, value]) => (typeof value === "string" ? [[key, value]] : [])),
  ) as ProductQuery;
}

function bound(value?: string) {
  const parsed = Number(value);
  return value && !Number.isNaN(parsed) ? parsed : undefined;
}

/** True when the query asks for something the backend cannot filter itself. */
export function hasLocalFilters(query: ProductQuery): boolean {
  return bound(query.min_price) !== undefined
    || bound(query.max_price) !== undefined
    || query.availability === "in_stock";
}

export function filterProducts(products: Product[], query: ProductQuery): Product[] {
  const min = bound(query.min_price);
  const max = bound(query.max_price);
  const inStock = query.availability === "in_stock";

  return products.filter((product) =>
    (min === undefined || (product.priceMax ?? product.price) >= min)
    && (max === undefined || product.price <= max)
    && (!inStock || product.stockStatus !== "out_of_stock"));
}
