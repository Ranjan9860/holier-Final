import { CATALOG_PAGE_SIZE } from "@/constants/pagination";
import type { Metadata } from "next";
import { notFound } from "next/navigation";

import Catalog from "../../../components/Catalog/Catalog";
import CategoryBanner from "../../../components/Catalog/CategoryBanner";
import { getCatalogFilters, getProductsForCategories, parseProductQuery } from "@/lib/api/products";
import { categoryAncestors, categoryChildren, categoryDescendants, categoryPath, categorySlug } from "@/lib/catalog";

type Props = PageProps<"/shop/category/[slug]">;

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const category = (await getCatalogFilters()).categories.find((item) => categorySlug(item) === slug);
  return category
    ? { title: `${category.category_name} | Holier`, description: category.description || `Shop ${category.category_name} at Holier.`, alternates: { canonical: `/shop/category/${encodeURIComponent(slug)}` } }
    : {};
}

export default async function CategoryPage({ params, searchParams }: Props) {
  const [{ slug }, rawQuery, filters] = await Promise.all([params, searchParams, getCatalogFilters()]);
  const category = filters.categories.find((item) => categorySlug(item) === slug);
  if (!category) notFound();

  const ancestors = categoryAncestors(filters.categories, category.id);
  const children = categoryChildren(filters.categories, category.id);
  const descendants = categoryDescendants(filters.categories, category.id);
  const breadcrumb = [
    { name: "Categories", href: "/categories" },
    ...ancestors.map((ancestor) => ({ name: ancestor.category_name, href: categoryPath(ancestor) })),
  ];

  const query = { ...parseProductQuery(rawQuery), category_id: category.id };
  const categoryIds = [category.id, ...descendants.map((child) => child.id)];
  const { products, meta } = await getProductsForCategories(categoryIds, {
    ...query,
    per_page: String(CATALOG_PAGE_SIZE),
  });

  return (
    <Catalog
      banner={
        <CategoryBanner
          slug={slug}
          title={category.category_name}
          eyebrow="Collection"
          description={category.description}
          breadcrumb={breadcrumb}
          subcategories={children.map((child) => ({
            name: child.category_name,
            href: categoryPath(child),
          }))}
        />
      }
      title={category.category_name}
      description={category.description}
      products={products}
      meta={meta}
      query={query}
      basePath={`/shop/category/${encodeURIComponent(slug)}`}
      {...filters}
    />
  );
}
