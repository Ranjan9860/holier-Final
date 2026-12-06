import EmptyState from "@/components/ui/shared/EmptyState";
import { EMPTY_STATE } from "@/constants/empty-state";
import { CategoryGrid, Section } from "../components/Home/HomeSections";
import { getCatalogFilters } from "@/lib/api/products";
import { cmsMetadata } from "@/lib/cms-metadata";

export const generateMetadata = () => cmsMetadata("/categories", { title: "Categories | Holier" });

export default async function CategoriesPage() {
  const { categories } = await getCatalogFilters();

  return (
    <main>
      <Section title="Categories" eyebrow={`${categories.length} categories`}>
        {categories.length > 0 ? (
          <CategoryGrid categories={categories} />
        ) : (
          <EmptyState {...EMPTY_STATE.CATEGORIES} actionLabel="Browse the shop" actionHref="/shop" />
        )}
      </Section>
    </main>
  );
}
