import "server-only";
import { apiGet } from "@/lib/api/server";

/**
 * Server-side GET for server components and metadata. Uses the storefront token
 * and automatically serves demo data when DEMO_MODE=true.
 */
export function serverFetch<T>(path: string): Promise<T> {
  return apiGet<T>(path);
}

/** Same as `serverFetch` but resolves to `fallback` instead of throwing. */
export async function serverFetchOr<T>(path: string, fallback: T): Promise<T> {
  try {
    return await serverFetch<T>(path);
  } catch {
    return fallback;
  }
}
