/** Copy for the shared EmptyState component, one entry per page. */
export const EMPTY_STATE = {
  PRODUCTS: { title: "No products found", description: "Try a different search or clear the filters." },
  SALE: { title: "No sale is running right now", description: "Flash sales appear here as soon as one starts." },
  CATEGORIES: { title: "No categories yet", description: "No categories are published yet." },
  CART: { title: "Your cart is empty", description: "Looks like you haven't added anything to your cart yet." },
  WISHLIST: { title: "Your wishlist is empty", description: "Looks like you haven't saved anything to your wishlist yet." },
  CHECKOUT: { title: "Your cart is empty", description: "Add products before proceeding to checkout." },
  ORDERS: { title: "No orders yet", description: "You haven’t placed an order yet." },
  ADDRESSES: { title: "No saved addresses", description: "Add an address to speed up checkout." },
} as const;
