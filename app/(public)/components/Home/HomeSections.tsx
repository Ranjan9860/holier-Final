import Image from "next/image";
import Link from "next/link";

import ProductCard from "@/components/ProductCard/ProductCard";
import FlashSaleTimer from "../Catalog/FlashSaleTimer";
import type { ApiCategory } from "@/types/api";
import type { Product } from "@/types/product";
import { buildCategoryTree, categoryPath, type CategoryNode } from "@/lib/catalog";

import styles from "./Home.module.css";

/* =========================================================
   SHOP BY CATEGORY
========================================================= */

function CategoryChildList({
  categories,
  ariaLabel,
  nested = false,
}: {
  categories: CategoryNode[];
  ariaLabel?: string;
  nested?: boolean;
}) {
  return (
    <ul
      className={`${styles.categoryChildren} ${nested ? styles.categoryChildrenNested : ""}`}
      aria-label={ariaLabel}
    >
      {categories.map((child) => (
        <li key={child.id}>
          <Link href={categoryPath(child)}>
            <span>{child.category_name}</span>
          </Link>
          {child.children.length > 0 && (
            <CategoryChildList categories={child.children} nested />
          )}
        </li>
      ))}
    </ul>
  );
}

function CategoryChildren({ category }: { category: CategoryNode }) {
  if (category.children.length === 0) return null;

  return (
    <div className={styles.categoryBranch}>
      <span className={styles.categoryBranchLabel}>Shop by category</span>
      <CategoryChildList
        categories={category.children}
        ariaLabel={`Shop ${category.category_name} by category`}
      />
    </div>
  );
}

export function CategoryGrid({
  categories,
  limit,
  nested = false,
}: {
  categories: ApiCategory[];
  limit?: number;
  nested?: boolean;
}) {
  const tree = buildCategoryTree(categories);
  const shown = limit ? tree.slice(0, limit) : tree;
  if (shown.length === 0) return null;

  return (
    <div
      className={styles.categoryGrid}
      style={{ "--cols": Math.min(shown.length, 4) } as React.CSSProperties}
    >
      {shown.map((category) => (
        <article key={category.id} className={styles.categoryCard}>
          <Link href={categoryPath(category)} className={styles.categoryCardLink}>
            <div className={styles.categoryImage}>
              {category.category_image ? (
                <Image
                  src={category.category_image}
                  alt={category.category_name}
                  fill
                  sizes="(max-width: 1023px) 50vw, 25vw"
                  className={styles.cover}
                  unoptimized
                />
              ) : (
                <span className={styles.categoryInitial}>
                  {category.category_name.charAt(0)}
                </span>
              )}
            </div>

            <h3>{category.category_name}</h3>

            {category.description && (
              <p className={styles.categoryDescription}>{category.description}</p>
            )}
          </Link>

          {nested && <CategoryChildren category={category} />}
        </article>
      ))}
    </div>
  );
}

/* =========================================================
   SECTION WRAPPER
========================================================= */

export function Section({
  title,
  eyebrow,
  link,
  linkLabel,
  children,
}: {
  title: string;
  eyebrow?: React.ReactNode;
  link?: string;
  linkLabel?: string;
  children: React.ReactNode;
}) {
  return (
    <section className={styles.section}>
      <div className="container ">
        <div className={styles.sectionHeader}>
          <div>
            {eyebrow && <span className="eyebrow">{eyebrow}</span>}
            <h2>{title}</h2>
          </div>

          {link && (
            <Link href={link} className={styles.sectionLink}>
              {linkLabel || "View all"}
            </Link>
          )}
        </div>

        {children}
      </div>
    </section>
  );
}

/* =========================================================
   PRODUCT GRID SECTION
========================================================= */

export function ProductSection({
  title,
  eyebrow,
  products,
  link,
  linkLabel,
  markNew = false,
}: {
  title: string;
  eyebrow?: string;
  products: Product[];
  link?: string;
  linkLabel?: string;
  /** Label products "New" — only for lists sorted by newest. */
  markNew?: boolean;
}) {
  if (products.length === 0) return null;

  return (
    <Section title={title} eyebrow={eyebrow} link={link} linkLabel={linkLabel}>
      <div className="product-grid ">
        {products.map((product) => (
          <ProductCard key={product.id} product={product} isNew={markNew} />
        ))}
      </div>
    </Section>
  );
}

/* =========================================================
   EDITORIAL CAMPAIGN
   Brand content, static until the backend manages banners.
========================================================= */

/* =========================================================
   ACTIVE SALE
========================================================= */

export function SaleSection({ products }: { products: Product[] }) {
  if (products.length === 0) return null;

  const sale = products[0].sale;

  return (
    <Section
      title={sale?.name || "Sale"}
      eyebrow={<FlashSaleTimer endsAt={sale?.endsAt} />}
      link="/sale"
      linkLabel="All sale items"
    >
      <div className="product-grid">
        {products.slice(0, 8).map((product) => (
          <ProductCard
            key={`${product.id}-${product.sale?.variantId || "base"}`}
            product={product}
          />
        ))}
      </div>
    </Section>
  );
}
