/** Search engines may index only a real production deployment, never staging, dev or the client demo. */
export const allowIndexing = () =>
  process.env.NODE_ENV === "production"
  && process.env.DEMO_MODE !== "true"
  && (process.env.APP_ENV ?? "production") === "production";

/** Private or transactional pages. They get noindex and stay crawlable in robots.txt so crawlers can see the noindex. */
const PRIVATE_PREFIXES = ["/auth", "/reset-password", "/verify-email", "/account", "/order", "/cart", "/checkout", "/wishlist", "/403", "/404"];

export const isPrivatePath = (pathname: string) =>
  PRIVATE_PREFIXES.some((prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`));
