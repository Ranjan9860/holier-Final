import assert from "node:assert/strict";
import test from "node:test";

import {
  buildCategoryTree,
  categoryAncestors,
  categoryChildren,
  categoryDescendants,
  categoryPath,
  filterProducts,
  hasLocalFilters,
  parseProductQuery,
  rollupCategoryCounts,
  visibleCategories,
} from "./catalog.ts";

const products = [
  { id: "a", price: 100, stockStatus: "in_stock" },
  { id: "b", price: 400, priceMax: 900, stockStatus: "out_of_stock" },
  { id: "c", price: 1000, stockStatus: "low_stock" },
];

test("only filters locally when price or availability is requested", () => {
  assert.equal(hasLocalFilters({ q: "shirt", category_id: "1" }), false);
  assert.equal(hasLocalFilters({ min_price: "" }), false);
  assert.equal(hasLocalFilters({ min_price: "100" }), true);
  assert.equal(hasLocalFilters({ availability: "in_stock" }), true);
});

test("filters by price range using the full range of variant products", () => {
  assert.deepEqual(filterProducts(products, { min_price: "500" }).map((product) => product.id), ["b", "c"]);
  assert.deepEqual(filterProducts(products, { max_price: "400" }).map((product) => product.id), ["a", "b"]);
  assert.deepEqual(
    filterProducts(products, { min_price: "200", max_price: "500", availability: "in_stock" }).map((product) => product.id),
    [],
  );
});

test("keeps only string search params", () => {
  assert.deepEqual(parseProductQuery({ q: "shirt", tags: ["a", "b"], page: undefined }), { q: "shirt" });
});

test("uses category slugs in storefront URLs", () => {
  assert.equal(categoryPath({ id: "uuid", category_name: "Men's Shirts", category_slug: "mens-shirts" }), "/shop/category/mens-shirts");
});

const categoryRows = [
  { id: "root", category_name: "Root", product_count: 2 },
  { id: "child", category_name: "Child", parent_category_id: "root", product_count: 3 },
  { id: "grandchild", category_name: "Grandchild", parent_category_id: "child", product_count: 1 },
  { id: "orphan", category_name: "Orphan", parent_category_id: "missing", product_count: 1 },
];

test("builds a parent → child category tree and keeps orphans as roots", () => {
  const tree = buildCategoryTree(categoryRows);
  assert.deepEqual(tree.map((category) => category.id), ["root", "orphan"]);
  assert.equal(tree[0].children[0].id, "child");
  assert.equal(tree[0].children[0].children[0].id, "grandchild");
});

test("does not hang on a category cycle", () => {
  const tree = buildCategoryTree([
    { id: "a", category_name: "A", parent_category_id: "b" },
    { id: "b", category_name: "B", parent_category_id: "a" },
  ]);
  assert.deepEqual(tree.map((category) => category.id).sort(), ["a", "b"]);
  assert.equal(tree.every((category) => category.children.length === 0), true);
});

test("walks ancestors and direct children", () => {
  assert.deepEqual(categoryAncestors(categoryRows, "grandchild").map((category) => category.id), ["root", "child"]);
  assert.deepEqual(categoryChildren(categoryRows, "root").map((category) => category.id), ["child"]);
});

test("keeps the parent of a visible child even when the parent itself is empty", () => {
  const rows = [
    { id: "root", category_name: "Root", product_count: 0 },
    { id: "child", category_name: "Child", parent_category_id: "root", product_count: 3 },
    { id: "empty", category_name: "Empty", product_count: 0 },
  ];
  assert.deepEqual(visibleCategories(rows).map((category) => category.id), ["root", "child"]);
});

test("lists every descendant category below a grouping category", () => {
  assert.deepEqual(categoryDescendants(categoryRows, "root").map((category) => category.id), ["child", "grandchild"]);
  assert.deepEqual(categoryDescendants(categoryRows, "grandchild"), []);
});

test("rolls descendant product counts into parent category counts", () => {
  const rolled = rollupCategoryCounts(categoryRows);
  const counts = Object.fromEntries(rolled.map((category) => [category.id, category.product_count]));
  assert.equal(counts.root, 6);
  assert.equal(counts.child, 4);
  assert.equal(counts.grandchild, 1);
});
