"use client";

import { useEffect, useState } from "react";
import { X } from "lucide-react";

import type { ApiCategory } from "@/types/api";
import { buildCategoryTree, type CategoryNode, type ProductQuery } from "@/lib/catalog";

import styles from "./CatalogFilters.module.css";

const CATEGORY_PREVIEW = 6;
const PRICE_DEBOUNCE_MS = 600;

function containsCategory(category: CategoryNode, id?: string): boolean {
  return Boolean(id) && (category.id === id || category.children.some((child) => containsCategory(child, id)));
}

function CategoryOption({
  category,
  depth,
  selectedId,
  onCategory,
}: {
  category: CategoryNode;
  depth: number;
  selectedId?: string;
  onCategory: (id: string) => void;
}) {
  return (
    <>
      <label className={styles.option} style={depth > 0 ? { paddingLeft: `${depth}rem` } : undefined}>
        <input
          type="radio"
          name="category"
          checked={category.id === selectedId}
          onChange={() => onCategory(category.id)}
        />
        <span>{category.category_name}</span>
      </label>
      {category.children.map((child) => (
        <CategoryOption
          key={child.id}
          category={child}
          depth={depth + 1}
          selectedId={selectedId}
          onCategory={onCategory}
        />
      ))}
    </>
  );
}

type Props = {
  categories: ApiCategory[];
  query: ProductQuery;
  /** Merges a change into the URL; every change applies immediately. */
  onApply: (patch: Partial<ProductQuery>) => void;
  onCategory: (id: string) => void;
  onClear: () => void;
};

type Chip = { key: string; label: string; remove: () => void };

export default function CatalogFilters({ categories, query, onApply, onCategory, onClear }: Props) {
  const [showAll, setShowAll] = useState(false);
  const [min, setMin] = useState(query.min_price || "");
  const [max, setMax] = useState(query.max_price || "");

  // Keep the inputs in step when the URL changes elsewhere (chips, clear all, back button).
  const [synced, setSynced] = useState({ min: query.min_price || "", max: query.max_price || "" });
  if (synced.min !== (query.min_price || "") || synced.max !== (query.max_price || "")) {
    setSynced({ min: query.min_price || "", max: query.max_price || "" });
    setMin(query.min_price || "");
    setMax(query.max_price || "");
  }

  useEffect(() => {
    if (min === (query.min_price || "") && max === (query.max_price || "")) return;
    const timer = setTimeout(() => onApply({ min_price: min, max_price: max }), PRICE_DEBOUNCE_MS);
    return () => clearTimeout(timer);
    // onApply is recreated each render; only typing should restart the timer.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [min, max]);

  const tree = buildCategoryTree(categories);
  const selected = categories.find((category) => category.id === query.category_id);
  const selectedRoot = tree.find((category) => containsCategory(category, query.category_id));
  const chips: Chip[] = [
    ...(query.q ? [{ key: "q", label: `“${query.q}”`, remove: () => onApply({ q: "" }) }] : []),
    ...(selected ? [{ key: "category", label: selected.category_name, remove: () => onCategory("") }] : []),
    ...(query.availability === "in_stock" ? [{ key: "stock", label: "In stock", remove: () => onApply({ availability: "" }) }] : []),
    ...(query.min_price ? [{ key: "min", label: `From ${query.min_price}`, remove: () => onApply({ min_price: "" }) }] : []),
    ...(query.max_price ? [{ key: "max", label: `Up to ${query.max_price}`, remove: () => onApply({ max_price: "" }) }] : []),
  ];

  // Keep the branch holding the selected category visible even when it sits beyond the preview.
  const preview = tree.slice(0, CATEGORY_PREVIEW);
  const visible = showAll
    ? tree
    : selectedRoot && !preview.includes(selectedRoot)
      ? [...preview, selectedRoot]
      : preview;
  const hiddenCount = tree.length - visible.length;

  return (
    <div className={styles.panel}>
      <div className={styles.head}>
        <h2 className={styles.title}>Filters</h2>
        {chips.length > 0 && (
          <button type="button" className={styles.link} onClick={onClear}>
            Clear all
          </button>
        )}
      </div>

      {chips.length > 0 && (
        <ul className={styles.chips} aria-label="Active filters">
          {chips.map((chip) => (
            <li key={chip.key} className={styles.chip}>
              <span>{chip.label}</span>
              <button type="button" onClick={chip.remove} aria-label={`Remove filter ${chip.label}`}>
                <X size={12} aria-hidden="true" />
              </button>
            </li>
          ))}
        </ul>
      )}

      {categories.length > 0 && (
        <fieldset className={styles.group}>
          <legend>Category</legend>
          <label className={styles.option}>
            <input type="radio" name="category" checked={!query.category_id} onChange={() => onCategory("")} />
            <span>All categories</span>
          </label>
          {visible.map((category) => (
            <CategoryOption
              key={category.id}
              category={category}
              depth={0}
              selectedId={query.category_id}
              onCategory={onCategory}
            />
          ))}
          {(hiddenCount > 0 || showAll) && (
            <button type="button" className={styles.link} onClick={() => setShowAll((value) => !value)} aria-expanded={showAll}>
              {showAll ? "View less" : `View ${hiddenCount} more`}
            </button>
          )}
        </fieldset>
      )}

      <fieldset className={styles.group}>
        <legend>Price</legend>
        <div className={styles.price}>
          <input
            type="number"
            inputMode="numeric"
            min="0"
            placeholder="Min"
            aria-label="Minimum price"
            value={min}
            onChange={(event) => setMin(event.target.value)}
          />
          <span aria-hidden="true">–</span>
          <input
            type="number"
            inputMode="numeric"
            min="0"
            placeholder="Max"
            aria-label="Maximum price"
            value={max}
            onChange={(event) => setMax(event.target.value)}
          />
        </div>
      </fieldset>

      <fieldset className={styles.group}>
        <legend>Availability</legend>
        <label className={styles.option}>
          <input
            type="checkbox"
            checked={query.availability === "in_stock"}
            onChange={(event) => onApply({ availability: event.target.checked ? "in_stock" : "" })}
          />
          <span>In stock only</span>
        </label>
      </fieldset>
    </div>
  );
}
