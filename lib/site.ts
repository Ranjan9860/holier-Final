/** Public origin of this storefront (no trailing slash), or null when SITE_URL is not set. */
export const siteUrl = (): string | null => process.env.SITE_URL?.trim().replace(/\/+$/, "") || null;
