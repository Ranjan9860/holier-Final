"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { Search, X } from "lucide-react";

import { buildCategoryTree, categoryDescendants, categoryPath } from "@/lib/catalog";
import { formatPrice, formatPriceRange } from "@/lib/format";
import {
  collectionPreviews,
  searchPreview,
  type SearchPreview,
} from "./actions";

type Row = { key: string; title: string; href: string; items: SearchPreview[] };
import type { ApiCategory } from "@/types/api";

import styles from "./SearchOverlay.module.css";

/**
 * Full-screen search, driven by the `?search` URL param so it can be linked to,
 * survives refresh, and closes with the browser's back button.
 */
export default function SearchOverlay({
  categories,
}: {
  categories: ApiCategory[];
}) {
  const params = useSearchParams();
  const pathname = usePathname();
  const router = useRouter();
  const inputRef = useRef<HTMLInputElement>(null);
  const open = params.has("search");
  const [term, setTerm] = useState("");
  const [rows, setRows] = useState<Row[] | null>(null);
  const rootCategories = buildCategoryTree(categories);

  const close = () => {
    const next = new URLSearchParams(params.toString());
    next.delete("search");
    router.replace(next.size ? `${pathname}?${next}` : pathname, {
      scroll: false,
    });
  };

  useEffect(() => {
    if (!open) return;
    inputRef.current?.focus();
    const onKey = (event: KeyboardEvent) => event.key === "Escape" && close();
    document.addEventListener("keydown", onKey);
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = previous;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  // Empty search: the first two collections, newest first. Typing: live matches (debounced).
  const previewTargets = rootCategories.slice(0, 2).map((category) => ({
    category,
    previewId:
      category.product_count === 0
        ? categoryDescendants(categories, category.id).find((descendant) => (descendant.product_count ?? 0) > 0)?.id ?? category.id
        : category.id,
  }));
  const firstTwoKey = previewTargets.map((target) => target.previewId).join(",");

  useEffect(() => {
    if (!open) return;
    let stale = false;
    const trimmed = term.trim();

    const timer = window.setTimeout(
      async () => {
        let next: Row[];
        if (trimmed) {
          const items = await searchPreview(trimmed);
          next = [
            {
              key: "results",
              title: `Results for “${trimmed}”`,
              href: `/shop?q=${encodeURIComponent(trimmed)}`,
              items,
            },
          ];
        } else if (previewTargets.length > 0) {
          const byId = await collectionPreviews(
            previewTargets.map((target) => target.previewId),
          );
          next = previewTargets
            .map(({ category, previewId }) => ({
              key: category.id,
              title: category.category_name,
              href: categoryPath(category),
              items: byId[previewId] ?? [],
            }))
            .filter((row) => row.items.length > 0);
        } else {
          next = [
            {
              key: "new",
              title: "Just in",
              href: "/new-arrivals",
              items: await searchPreview(""),
            },
          ];
        }
        if (!stale) setRows(next);
      },
      trimmed ? 300 : 0,
    );

    return () => {
      stale = true;
      window.clearTimeout(timer);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, term, firstTwoKey]);

  if (!open) return null;

  const searching = term.trim().length > 0;

  return (
    <div
      className={styles.overlay}
      role="dialog"
      aria-modal="true"
      aria-label="Search"
    >
      <div className={styles.inner}>
        <header className={styles.top}>
          <Link href="/" className={styles.logo} aria-label="Holier — home">
            <Image
              src="/image/holier-logo.png"
              alt="Holier"
              width={140}
              height={50}
            />
          </Link>
          <button
            type="button"
            className={styles.close}
            aria-label="Close search"
            onClick={close}
          >
            <X size={24} strokeWidth={1.4} />
          </button>
        </header>

        <form className={styles.form} action="/shop" role="search">
          <Search size={18} strokeWidth={1.4} aria-hidden="true" />
          <input
            ref={inputRef}
            name="q"
            type="search"
            placeholder="Search for a product"
            aria-label="Search products"
            autoComplete="off"
            value={term}
            onChange={(event) => setTerm(event.target.value)}
          />
        </form>

        {rootCategories.length > 0 && (
          <nav className={styles.suggestions} aria-label="Browse collections">
            <span className={styles.label}>Collections</span>
            <ul>
              {rootCategories.slice(0, 6).map((category) => (
                <li key={category.id}>
                  <Link href={categoryPath(category)}>
                    {category.category_name}
                  </Link>
                </li>
              ))}
              <li>
                <Link href="/new-arrivals">New Arrivals</Link>
              </li>
            </ul>
          </nav>
        )}
      </div>

      <div className={styles.rows} aria-live="polite">
        {rows === null ? (
          <section className={styles.row} aria-hidden="true">
            <div className={styles.rowHead}>
              <span className={styles.skeletonTitle} />
            </div>
            <div className={styles.grid}>
              {Array.from({ length: 6 }, (_, index) => (
                <div key={index} className={styles.skeleton} />
              ))}
            </div>
          </section>
        ) : rows.every((row) => row.items.length === 0) ? (
          <p className={styles.empty}>
            {searching
              ? "No products match your search."
              : "New products will appear here."}
          </p>
        ) : (
          rows.map((row) => (
            <section
              key={row.key}
              className={styles.row}
              aria-label={row.title}
            >
              <div className={styles.rowHead}>
                <h2>{row.title}</h2>
                <Link href={row.href}>
                  {searching ? "View all results" : "View all"}
                </Link>
              </div>
              <ul className={styles.grid}>
                {row.items.map((product) => (
                  <li key={product.id}>
                    <Link href={product.href} className={styles.product}>
                      <span className={styles.thumb}>
                        <Image
                          src={product.image}
                          alt=""
                          fill
                          sizes="(max-width: 767px) 46vw, (max-width: 1023px) 30vw, 17vw"
                          unoptimized
                        />
                      </span>
                      <span className={styles.name}>{product.title}</span>
                      <span className={styles.price}>
                        {formatPriceRange(product.price, product.priceMax)}
                        {product.oldPrice && (
                          <del>{formatPrice(product.oldPrice)}</del>
                        )}
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            </section>
          ))
        )}
      </div>
    </div>
  );
}
