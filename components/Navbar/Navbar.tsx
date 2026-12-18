"use client";

import { Suspense, useEffect, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useCart } from "@/context/CartContext";
import { useWishlist } from "@/context/WishlistContext";
import { useAuth } from "@/context/AuthContext";
import { buildCategoryTree, categoryPath, type CategoryNode } from "@/lib/catalog";
import type { ApiCategory } from "@/types/api";

import SearchOverlay from "@/components/Search/SearchOverlay";

import VerifyEmailNotice from "@/components/VerifyEmailNotice/VerifyEmailNotice";
import styles from "./Navbar.module.css";

import {
  LoaderCircle,
  Menu,
  Search,
  UserRound,
  Heart,
  ShoppingBag,
  X,
} from "lucide-react";

type NavbarProps = {
  categories: ApiCategory[];
  hasSale: boolean;
};

function containsPath(category: CategoryNode, pathname: string): boolean {
  return category.children.some((child) => pathname === categoryPath(child) || containsPath(child, pathname));
}

function SideCategoryLinks({
  categories,
  pathname,
  onNavigate,
}: {
  categories: CategoryNode[];
  pathname: string;
  onNavigate: () => void;
}) {
  return (
    <ul className={styles.sideCategoryList}>
      {categories.map((category) => {
        const current = pathname === categoryPath(category);
        const active = current || containsPath(category, pathname);
        return (
          <li key={category.id}>
            <Link
              href={categoryPath(category)}
              onClick={onNavigate}
              className={`${styles.sideCategoryLink} ${active ? styles.sideCategoryActive : ""}`}
              aria-current={current ? "page" : undefined}
            >
              <span>{category.category_name}</span>
            </Link>
            {category.children.length > 0 && (
              <div className={styles.sideCategoryChildren}>
                <SideCategoryLinks categories={category.children} pathname={pathname} onNavigate={onNavigate} />
              </div>
            )}
          </li>
        );
      })}
    </ul>
  );
}

export default function Navbar({ categories, hasSale }: NavbarProps) {
  const rootCategories = buildCategoryTree(categories);
  const pathname = usePathname();
  const authHref = `/auth?returnTo=${encodeURIComponent(pathname)}`;
  const { cartCount, loading: cartLoading } = useCart();
  const { items: wishlistItems, loading: wishlistLoading } = useWishlist();
  const { customer, logout } = useAuth();
  const [menuOpen, setMenuOpen] = useState(false);
  const headerRef = useRef<HTMLElement>(null);

  useEffect(() => {
    const closeDropdowns = (event: PointerEvent) => {
      headerRef.current?.querySelectorAll("details[open]").forEach((menu) => {
        if (!menu.contains(event.target as Node)) menu.removeAttribute("open");
      });
    };
    document.addEventListener("pointerdown", closeDropdowns);
    return () => document.removeEventListener("pointerdown", closeDropdowns);
  }, []);

  const closeDropdown = (event: React.MouseEvent<HTMLElement>) =>
    event.currentTarget.closest("details")?.removeAttribute("open");

  useEffect(() => {
    if (!menuOpen) return;
    const onKey = (event: KeyboardEvent) =>
      event.key === "Escape" && setMenuOpen(false);
    document.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
    };
  }, [menuOpen]);

  const linkClass = (href: string) =>
    pathname === href
      ? `${styles.navLink} ${styles.activeNav}`
      : styles.navLink;

  return (
    <header className={styles.siteHeader} ref={headerRef}>
      <div className={styles.headerContainer}>
        {/* LEFT: mobile menu button + desktop navigation */}
        <div className={styles.headerLeft}>
          <button
            type="button"
            className={styles.menuButton}
            aria-label="Open menu"
            aria-expanded={menuOpen}
            onClick={() => setMenuOpen(true)}
          >
            <Menu size={22} strokeWidth={1.4} />
          </button>

          <nav className={styles.headerNav} aria-label="Primary">
            <Link href="/shop" className={linkClass("/shop")}>
              Shop
            </Link>

            <Link href="/categories" className={linkClass("/categories")}>
              Categories
            </Link>

            <Link href="/new-arrivals" className={linkClass("/new-arrivals")}>
              New Arrivals
            </Link>

            {hasSale && (
              <Link href="/sale" className={`${linkClass("/sale")} ${styles.saleLink}`}>
                Sale
              </Link>
            )}
          </nav>
        </div>

        {/* CENTER: wordmark */}
        <Link href="/" className={styles.headerLogo} aria-label="Holier — home">
          <Image
            src="/image/holier-logo.png"
            alt="Holier"
            width={140}
            height={50}
            priority
          />
        </Link>

        {/* =================================================
            ACTION ICONS
        ================================================= */}

        <div className={styles.headerActions}>
          {/* SEARCH */}

          <Link
            href="?search"
            scroll={false}
            aria-label="Search"
            className={styles.iconLink}
          >
            <Search size={20} strokeWidth={1.4} />
          </Link>

          {/* ACCOUNT */}

          <details className={styles.dropdown}>
            <summary aria-label="Account" className={styles.iconSummary}>
              {!customer ? (
                <UserRound size={20} strokeWidth={1.4} />
              ) : customer.image ? (
                <Image
                  src={customer.image}
                  alt=""
                  width={28}
                  height={28}
                  unoptimized
                  className={styles.accountAvatar}
                />
              ) : (
                <span className={styles.accountInitial} aria-hidden="true">
                  {customer.name.charAt(0).toUpperCase()}
                </span>
              )}
            </summary>

            <div className={styles.accountPanel}>
              {customer ? (
                <>
                  <Link
                    href="/account"
                    onClick={(event) =>
                      event.currentTarget
                        .closest("details")
                        ?.removeAttribute("open")
                    }
                  >
                    My account
                  </Link>
                  <button
                    type="button"
                    onClick={(event) => {
                      event.currentTarget
                        .closest("details")
                        ?.removeAttribute("open");
                      void logout();
                    }}
                  >
                    Logout
                  </button>
                </>
              ) : (
                <Link
                  href={authHref}
                  onClick={(event) =>
                    event.currentTarget
                      .closest("details")
                      ?.removeAttribute("open")
                  }
                >
                  Sign in
                </Link>
              )}
            </div>
          </details>

          {/* WISHLIST */}

          <Link
            href="/wishlist"
            aria-label="Wishlist"
            className={styles.iconLink}
          >
            <Heart size={20} strokeWidth={1.4} />

            {wishlistLoading ? (
              <LoaderCircle
                className={`${styles.badgeLoader} button-spinner`}
                aria-hidden="true"
              />
            ) : (
              wishlistItems.length > 0 && (
                <span className={styles.badge}>{wishlistItems.length}</span>
              )
            )}
          </Link>

          {/* CART */}

          <Link href="/cart" aria-label="Cart" className={styles.iconLink}>
            <ShoppingBag size={20} strokeWidth={1.4} />

            {cartLoading ? (
              <LoaderCircle
                className={`${styles.badgeLoader} button-spinner`}
                aria-hidden="true"
              />
            ) : (
              cartCount > 0 && <span className={styles.badge}>{cartCount}</span>
            )}
          </Link>
        </div>
      </div>

      <Suspense fallback={null}>
        <SearchOverlay categories={categories} />
      </Suspense>

      {/* =====================================================
          MOBILE SIDEBAR
      ===================================================== */}

      <>
        <div
          className={`${styles.menuOverlay} ${menuOpen ? styles.open : ""}`}
          onClick={() => setMenuOpen(false)}
          aria-hidden="true"
        />

        <aside
          className={`${styles.sideMenu} ${menuOpen ? styles.open : ""}`}
          aria-hidden={!menuOpen}
          inert={!menuOpen}
        >
          <div className={styles.sideMenuHeader}>
            <Link href="/" onClick={() => setMenuOpen(false)}>
              <Image
                src="/image/holier-logo.png"
                alt="Holier"
                width={100}
                height={36}
              />
            </Link>

            <button
              type="button"
              aria-label="Close menu"
              onClick={() => setMenuOpen(false)}
            >
              <X size={22} strokeWidth={1.6} />
            </button>
          </div>

          <form
            className={styles.sideSearch}
            action="/shop"
            onSubmit={() => setMenuOpen(false)}
          >
            <input
              name="q"
              type="search"
              placeholder="Search products"
              aria-label="Search products"
            />
          </form>

          <nav className={styles.sideMenuNav}>
            <Link href="/shop" onClick={() => setMenuOpen(false)}>
              Shop
            </Link>

            <Link href="/new-arrivals" onClick={() => setMenuOpen(false)}>
              New Arrivals
            </Link>

            {hasSale && (
              <Link href="/sale" className={styles.saleDrawerLink} onClick={() => setMenuOpen(false)}>
                Sale
              </Link>
            )}

            <Link href="/wishlist" onClick={() => setMenuOpen(false)}>
              Wishlist
            </Link>
          </nav>

          {rootCategories.length > 0 && (
            <div className={styles.sideCategories}>
              <span className="eyebrow">Collections</span>
              <SideCategoryLinks
                categories={rootCategories}
                pathname={pathname}
                onNavigate={() => setMenuOpen(false)}
              />
            </div>
          )}
        </aside>
      </>
      <VerifyEmailNotice />
    </header>
  );
}
