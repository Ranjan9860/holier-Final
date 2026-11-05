/** Root query keys; extend them (`[QUERY_KEY.ORDERS, page]`) to invalidate a family at once. */
export const QUERY_KEY = {
  PRODUCTS: "products",
  PRODUCT: "product",
  CATEGORIES: "categories",
  FLASH_SALES: "flash-sales",
  CART: "cart",
  WISHLIST: "wishlist",
  PROFILE: "profile",
  ADDRESSES: "addresses",
  ORDERS: "orders",
  ORDER: "order",
  PAYMENT_METHODS: "payment-methods",
  SHIPPING_LOCATIONS: "shipping-locations",
} as const;
