"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Heart, LoaderCircle } from "lucide-react";

import { Product } from "@/types/product";
import { useCart } from "@/context/CartContext";
import { useWishlist } from "@/context/WishlistContext";
import { formatPrice, formatPriceRange } from "@/lib/format";
import { swatchBackground } from "@/lib/swatches";

import styles from "./ProductCard.module.css";

type ProductCardProps = {
  product: Product;
  priority?: boolean;
  /** Show a "New" label — only passed by sections that list the newest products. */
  isNew?: boolean;
};


const optionValues = (product: Product, pattern: RegExp) => {
  const values = new Set<string>();
  for (const variant of product.variants ?? []) {
    for (const [name, value] of Object.entries(variant.options))
      if (pattern.test(name)) values.add(value);
  }
  return [...values];
};

export default function ProductCard({
  product,
  priority = false,
  isNew = false,
}: ProductCardProps) {
  const { addToCart } = useCart();
  const { toggleWishlist, isInWishlist } = useWishlist();
  const router = useRouter();
  const [cartPending, setCartPending] = useState(false);
  const [wishlistPending, setWishlistPending] = useState(false);

  const href = `/product/${product.slug || product.id}${product.sale?.variantId ? `?variant=${encodeURIComponent(product.sale.variantId)}` : ""}`;
  const outOfStock = product.stockStatus === "out_of_stock";
  const unavailable = outOfStock || product.price <= 0;
  const promotion = product.sale
    ? { name: product.sale.name, percentOff: product.sale.percentOff || 0 }
    : product.promotion;
  const saved = isInWishlist(product.id);
  const hoverImage = product.images?.find(
    (image) => image && image !== product.image,
  );
  const allColours = optionValues(product, /colou?r/i);
  const colours = allColours
    .map((name) => ({ name, background: swatchBackground(name) }))
    .filter((item): item is { name: string; background: string } => Boolean(item.background));
  const unmappedColourCount = allColours.length - colours.length;
  const sizes = optionValues(product, /size/i);

  // Variant products (including flash-sale items tied to one variant) need a chosen variant
  // before cart or wishlist identity exists, so they open the product page instead.
  const needsOptions = Boolean(product.hasVariants || product.sale?.variantId);
  const openOptions = () => router.push(href);
  const handleCart = async () => {
    if (needsOptions) return openOptions();
    setCartPending(true);
    try {
      await addToCart(product);
    } finally {
      setCartPending(false);
    }
  };
  const handleWishlist = async () => {
    if (needsOptions) return openOptions();
    setWishlistPending(true);
    try {
      await toggleWishlist(product.id);
    } finally {
      setWishlistPending(false);
    }
  };

  return (
    <article className={styles.card}>
      <div className={styles.imageWrapper}>
        <Link href={href} className={styles.imageLink}>
          <Image
            src={product.image}
            alt={product.seo?.altText || product.title}
            fill
            sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 25vw"
            className={styles.image}
            priority={priority}
            unoptimized
          />
          {hoverImage && (
            <Image
              src={hoverImage}
              alt=""
              fill
              sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 25vw"
              className={styles.hoverImage}
              unoptimized
            />
          )}
        </Link>

        {/* Badges are only rendered from real API state */}
        <div className={styles.badges}>
          {isNew && !promotion && !outOfStock && (
            <span className={styles.badge}>New</span>
          )}
          {promotion && promotion.percentOff > 0 && (
            <span className={styles.saleBadge}>−{promotion.percentOff}%</span>
          )}

          {outOfStock && <span className={styles.badge}>Out of stock</span>}

          {!outOfStock && product.stockStatus === "low_stock" && (
            <span className={styles.badge}>Low stock</span>
          )}
        </div>

        <button
          type="button"
          className={styles.wishlistButton}
          aria-label={
            needsOptions
              ? "Choose options to save this product"
              : saved
                ? "Remove from wishlist"
                : "Add to wishlist"
          }
          disabled={wishlistPending}
          aria-busy={wishlistPending}
          onClick={(event) => {
            event.stopPropagation();
            event.preventDefault();
            void handleWishlist();
          }}
        >
          {wishlistPending ? (
            <LoaderCircle
              className="button-spinner"
              size={17}
              aria-hidden="true"
            />
          ) : (
            <Heart
              size={17}
              strokeWidth={1.5}
              fill={saved ? "currentColor" : "none"}
            />
          )}
        </button>
      </div>

      <div className={styles.info}>
        {(product.category || product.brand) && (
          <p className={styles.meta}>{product.category || product.brand}</p>
        )}

        <Link href={href}>
          <h3 className={styles.title}>{product.title}</h3>
        </Link>

        <div className={styles.priceRow}>
          <span
            className={`${styles.price} ${promotion ? styles.priceSale : ""}`}
          >
            {formatPriceRange(product.price, product.priceMax)}
          </span>

          {product.oldPrice && (
            <del className={styles.oldPrice}>
              {formatPrice(product.oldPrice)}
            </del>
          )}
        </div>

        {promotion && <p className={styles.promoName}>{promotion.name}</p>}

        {colours.length > 0 ? (
          <ul className={styles.swatches} aria-label="Available colours">
            {colours.map(({ name, background }) => (
              <li key={name} title={name}>
                <span
                  className={styles.swatch}
                  style={{ background }}
                />
                <span className="sr-only">{name}</span>
              </li>
            ))}
            {unmappedColourCount > 0 && (
              <li className={styles.options}>+{unmappedColourCount}</li>
            )}
          </ul>
        ) : allColours.length > 0 ? (
          <p className={styles.options}>{allColours.join(" · ")}</p>
        ) : null}

        {sizes.length > 0 ? (
          <p className={styles.options}>{sizes.join(" · ")}</p>
        ) : product.hasVariants && product.variantCount && !product.sale ? (
          <p className={styles.options}>{product.variantCount} options</p>
        ) : null}

        {/* <button
          type="button"
          className={styles.cartButton}
          disabled={(unavailable && !needsOptions) || cartPending}
          aria-busy={cartPending}
          onClick={() => void handleCart()}
        >
          {cartPending ? <><LoaderCircle className="button-spinner" size={15} aria-hidden="true" /> Adding…</> : needsOptions ? "Choose options" : outOfStock ? "Out of stock" : "Add to cart"}
        </button> */}
      </div>
    </article>
  );
}
