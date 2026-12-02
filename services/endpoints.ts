import { buildQuery } from "@/services/buildQuery";

type PageParams = { page?: number; per_page?: number };
const id = encodeURIComponent;

/** Every storefront path, relative to the backend `/api/v1` (browser proxy and server fetch share them). */
const ENDPOINT = {
  PRODUCTS: {
    LIST: (params?: Record<string, string | number | undefined>) => buildQuery("products", params),
    DETAIL: (productId: string) => `products/${id(productId)}`,
    VARIANTS: (productId: string) => `products/${id(productId)}/variants`,
    REVIEWS: (productId: string) => `products/${id(productId)}/reviews`,
    CATEGORIES: (params?: PageParams) => buildQuery("products/categories", params),
  },

  FLASH_SALES: {
    ACTIVE: (params?: PageParams) => buildQuery("flash-sales/active", params),
  },

  CART: {
    GET: "cart",
    MERGE: "cart/merge",
    ITEMS: "cart/items",
    ITEM: (itemId: string) => `cart/items/${id(itemId)}`,
  },

  WISHLIST: {
    GET: "wishlist",
    MERGE: "wishlist/merge",
    ITEMS: "wishlist/items",
    ITEM: (itemId: string) => `wishlist/items/${id(itemId)}`,
    MOVE_TO_CART: (itemId: string) => `wishlist/items/${id(itemId)}/move-to-cart`,
  },

  AUTH: {
    LOGIN: "customer/login",
    REGISTER: "customer/register",
    LOGOUT: "customer/logout",
    FORGOT_PASSWORD: "customer/forgot-password",
    RESET_PASSWORD: "customer/reset-password",
    SOCIAL_REDIRECT: (provider: string) => `customer/auth/redirect/${provider}`,
    SOCIAL_EXCHANGE: "customer/auth/exchange",
    VERIFY_EMAIL: "customer/email/verify",
    RESEND_VERIFICATION: "customer/email/resend",
  },

  CUSTOMER: {
    PROFILE: "customer/profile",
    CHANGE_PASSWORD: "customer/password/change",
    ADDRESSES: "customer/address",
    ADDRESS: (addressId: string) => `customer/address/${id(addressId)}`,
    PAYMENT_METHODS: "customer/payment-methods",
  },

  SHIPPING: {
    LOCATIONS: (params?: { search?: string; page?: number }) => buildQuery("shipping/addresses", params),
    CHARGE: "shipping/charge",
  },

  ORDERS: {
    LIST: (params?: PageParams) => buildQuery("order", params),
    CREATE: "order",
    DETAIL: (orderId: string) => `order/${id(orderId)}`,
    GUEST_CREATE: "guest/order",
    GUEST_DETAIL: (orderNumber: string, guestAccessToken: string) =>
      buildQuery(`guest/order/${id(orderNumber)}`, { guest_access_token: guestAccessToken }),
  },
} as const;

export default ENDPOINT;
