import EmptyState from "@/components/ui/shared/EmptyState";
import { EMPTY_STATE } from "@/constants/empty-state";
import { CategoryGrid, Section } from "../components/Home/HomeSections";
import { getCatalogFilters } from "@/lib/api/products";
import { buildCategoryTree } from "@/lib/catalog";
import { cmsMetadata } from "@/lib/cms-metadata";

export const generateMetadata = () => cmsMetadata("/categories", { title: "Categories | Holier" });

export default async function CategoriesPage() {
  const { categories } = await getCatalogFilters();
  const roots = buildCategoryTree(categories);

  return (
    <main>
      <Section title="Categories" eyebrow={`${roots.length} collections`}>
        {roots.length > 0 ? (
          <CategoryGrid categories={categories} nested />
        ) : (
          <EmptyState {...EMPTY_STATE.CATEGORIES} actionLabel="Browse the shop" actionHref="/shop" />
        )}
      </Section>
    </main>
  );
}
