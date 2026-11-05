import type { Pagination } from "@/types/pagination";

export const DEFAULT_PAGINATION: Pagination = {
  page: 1,
  per_page: 24,
  total: 0,
  last_page: 1,
};

/** Products per page on catalog listings. */
export const CATALOG_PAGE_SIZE = 24;
/** The backend's per_page ceiling. */
export const MAX_PAGE_SIZE = 100;
export const PAGE_SIZE_OPTIONS = [12, 24, 48, 100];
