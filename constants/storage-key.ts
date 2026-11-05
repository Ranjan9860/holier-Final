export const STORAGE_KEY = {
  CART_TOKEN: "holier-cart-token",
  WISHLIST_TOKEN: "holier-wishlist-token",
  AUTH_MARKER: "holier-authenticated",
  AUTH_RETURN_TO: "holier-auth-return-to",
  BUY_NOW: "holier-buy-now",
} as const;

export const TOKEN_CONFIG = {
  cart: { storage: STORAGE_KEY.CART_TOKEN, header: "X-Cart-Token", meta: "cart_token" },
  wishlist: { storage: STORAGE_KEY.WISHLIST_TOKEN, header: "X-Wishlist-Token", meta: "wishlist_token" },
} as const;

export type TokenKind = keyof typeof TOKEN_CONFIG;
