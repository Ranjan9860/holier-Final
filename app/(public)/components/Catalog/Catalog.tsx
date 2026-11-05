"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, useTransition, type FormEvent, type ReactNode } from "react";
import { SlidersHorizontal, X } from "lucide-react";

import EmptyState from "@/components/ui/shared/EmptyState";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import ListPagination from "@/components/ui/shared/ListPagination";
import { EMPTY_STATE } from "@/constants/empty-state";
import { SORT_OPTIONS } from "@/constants/catalog";
import ProductCard from "@/components/ProductCard/ProductCard";
import type { ApiCategory, ApiMeta } from "@/types/api";
import { categoryPath, type ProductQuery } from "@/lib/catalog";
import type { Product } from "@/types/product";

import CatalogFilters from "./CatalogFilters";
import styles from "./Catalog.module.css";

type CatalogProps = {
  title: string;
  description?: ReactNode;
  products: Product[];
  meta?: ApiMeta;
  categories?: ApiCategory[];
  query?: ProductQuery;
  /** Where the filter form submits and pagination links point. */
  basePath: string;
  /** Off for listings the API cannot filter, sort, or paginate (flash sales). */
  controls?: boolean;
  empty?: ReactNode;
  /** Editorial banner that replaces the plain title block. */
  banner?: ReactNode;
};

export default function Catalog({
  title,
  description,
  products,
  meta,
  categories = [],
  query = {},
  basePath,
  controls = true,
  empty,
  banner,
}: CatalogProps) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [drawer, setDrawer] = useState(false);
  const drawerRef = useRef<HTMLElement>(null);
  const total = meta?.total ?? products.length;
  const currentPage = meta?.current_page ?? 1;
  const lastPage = meta?.last_page ?? 1;

  const search = (patch: Partial<ProductQuery> = {}) =>
    new URLSearchParams(
      Object.entries({ ...query, ...patch }).flatMap(([key, value]) =>
        value && key !== "page" && key !== "category_id" ? [[key, String(value)]] : [],
      ),
    );
  const withSearch = (path: string, params: URLSearchParams) => `${path}${params.size ? `?${params}` : ""}`;
  const go = (href: string) => startTransition(() => router.push(href, { scroll: false }));

  const pageHref = (page: number) => {
    const params = search();
    if (page > 1) params.set("page", String(page));
    return withSearch(basePath, params);
  };

  // The category lives in the path (/shop/category/slug), so changing it changes the route.
  const categoryHref = (id: string, patch: Partial<ProductQuery> = {}) => {
    const category = categories.find((item) => item.id === id);
    return withSearch(category ? categoryPath(category) : "/shop", search(patch));
  };

  const apply = (patch: Partial<ProductQuery>) =>
    go(query.category_id ? categoryHref(query.category_id, patch) : withSearch(basePath, search(patch)));
  const clearAll = () => go(query.category_id ? "/shop" : basePath);

  const submitSearch = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    apply({ q: String(new FormData(event.currentTarget).get("q") || "").trim() });
  };

  const activeCount = [query.q, query.category_id, query.min_price, query.max_price, query.availability === "in_stock"].filter(Boolean).length;

  useEffect(() => {
    if (!drawer) return;
    const onKey = (event: KeyboardEvent) => event.key === "Escape" && setDrawer(false);
    document.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    drawerRef.current?.focus();
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
    };
  }, [drawer]);

  return (
    <main className={`${styles.catalog} ${banner ? styles.withBanner : ""}`}>
      {banner}
      <div className="container">
        <header className={styles.header}>
          {!banner && <h1>{title}</h1>}
          {!banner && description && <p className={styles.description}>{description}</p>}
        </header>

        <div className={controls ? styles.content : undefined}>
          {controls && (
            <>
              {drawer && <div className={styles.backdrop} onClick={() => setDrawer(false)} aria-hidden="true" />}
              <aside
                ref={drawerRef}
                tabIndex={-1}
                className={`${styles.sidebar} ${drawer ? styles.sidebarOpen : ""}`}
                aria-label="Product filters"
              >
                <button type="button" className={styles.close} onClick={() => setDrawer(false)} aria-label="Close filters">
                  <X size={20} aria-hidden="true" />
                </button>
                <CatalogFilters categories={categories} query={query} onApply={apply} onCategory={(id) => go(categoryHref(id))} onClear={clearAll} />
                <div className={styles.drawerFooter}>
                  <button type="button" className={styles.show} onClick={() => setDrawer(false)}>
                    Show {total} {total === 1 ? "product" : "products"}
                  </button>
                </div>
              </aside>
            </>
          )}

          <section className={pending ? styles.pending : undefined} aria-busy={pending}>
            <div className={styles.toolbar}>
              <p className={styles.count} role="status">
                {total} {total === 1 ? "product" : "products"}
              </p>

              {controls && (
                <>
                  <button type="button" className={styles.filterToggle} onClick={() => setDrawer(true)}>
                    <SlidersHorizontal size={16} aria-hidden="true" />
                    Filters{activeCount > 0 && <span className={styles.badge}>{activeCount}</span>}
                  </button>

                  <form className={styles.search} role="search" onSubmit={submitSearch} key={query.q || ""}>
                    <input type="search" name="q" defaultValue={query.q || ""} placeholder="Search products" aria-label="Search products" />
                  </form>

                  <div className={styles.sort}>
                    <span id="sort-label">Sort by</span>
                    {/* Radix items cannot have an empty value, so "default" stands for no sort */}
                    <Select value={query.sort || "default"} onValueChange={(value) => apply({ sort: value === "default" ? "" : value })}>
                      <SelectTrigger aria-labelledby="sort-label">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="default">Default</SelectItem>
                        {SORT_OPTIONS.map((option) => (
                          <SelectItem key={option.value} value={option.value}>
                            {option.label}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                </>
              )}
            </div>

            {products.length > 0 ? (
              <div className="product-grid">
                {products.map((product, index) => (
                  <ProductCard key={`${product.id}-${product.sale?.variantId || "base"}`} product={product} priority={index < 4} />
                ))}
              </div>
            ) : (
              empty || <EmptyState {...EMPTY_STATE.PRODUCTS} actionLabel="Clear filters" actionHref={basePath} />
            )}

            {controls && <ListPagination page={currentPage} total={lastPage} getHref={pageHref} />}
          </section>
        </div>
      </div>
    </main>
  );
}
