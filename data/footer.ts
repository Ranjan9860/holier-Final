export type FooterLink = {
  name: string;
  href: string;
};

export const footerShopLinks: FooterLink[] = [
  {
    name: "New Arrivals",
    href: "/new-arrivals",
  },
  {
    name: "Shop",
    href: "/shop",
  },
  {
    name: "Categories",
    href: "/categories",
  },
  {
    name: "Sale",
    href: "/sale",
  },
];

export const footerAccountLinks: FooterLink[] = [
  { name: "My Account", href: "/account" },
  { name: "Orders & Returns", href: "/account?tab=orders" },
  { name: "Wishlist", href: "/wishlist" },
  { name: "Shopping Bag", href: "/cart" },
];
