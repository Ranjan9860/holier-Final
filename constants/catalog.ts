export const SORT_OPTIONS = [
  { value: "-created_at", label: "Newest" },
  { value: "ecommerce_selling_price", label: "Price: low to high" },
  { value: "-ecommerce_selling_price", label: "Price: high to low" },
] as const;

export const NEW_ARRIVALS_SORT = "-created_at";
export const HOME_NEW_ARRIVALS_LIMIT = 8;
export const HOME_CATEGORY_LIMIT = 6;
export const HOME_EDIT_LIMIT = 4;
