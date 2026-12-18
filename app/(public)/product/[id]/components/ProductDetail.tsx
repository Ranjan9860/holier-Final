"use client";

import { STORAGE_KEY } from "@/constants/storage-key";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Heart, LoaderCircle, Minus, Plus, Star } from "lucide-react";
import { formatDate } from "@/utils/date";
import { Button } from "@/components/ui/button";
import { swatchBackground } from "@/lib/swatches";

import styles from "./ProductDetail.module.css";

import { Product, type ProductVariant } from "@/types/product";
import { formatPrice, formatPriceRange } from "@/lib/format";

import { toast } from "react-toastify";
import { useCart } from "@/context/CartContext";
import { useWishlist } from "@/context/WishlistContext";
import { useAuth } from "@/context/AuthContext";
import { storefrontRequest, StorefrontError } from "@/lib/api/client";
import ENDPOINT from "@/services/endpoints";
import { fallbackImage } from "@/lib/api/mappers";

type ProductDetailProps = {
  product: Product;
  initialVariantId?: string;
};

export default function ProductDetail({
  product,
  initialVariantId,
}: ProductDetailProps) {
  const { addToCart } = useCart();
  const { toggleWishlist, isInWishlist } = useWishlist();
  const { customer } = useAuth();
  const router = useRouter();

  const variants = product.variants || [];
  const optionNames = [
    ...new Set(variants.flatMap((variant) => Object.keys(variant.options))),
  ];

  const defaultVariant = variants.reduce<ProductVariant | undefined>(
    (best, variant) => {
      if (!best) return variant;
      if (variant.price !== best.price) {
        return variant.price < best.price ? variant : best;
      }
      const variantInStock = variant.stockStatus !== "out_of_stock";
      const bestInStock = best.stockStatus !== "out_of_stock";
      if (variantInStock !== bestInStock) return variantInStock ? variant : best;
      return best;
    },
    undefined,
  );

  const [selection, setSelection] = useState<Record<string, string>>(
    () =>
      variants.find((variant) => variant.id === initialVariantId)?.options ||
      defaultVariant?.options ||
      {},
  );
  const [activeImage, setActiveImage] = useState(0);
  const [quantity, setQuantity] = useState(1);
  const [cartMessage, setCartMessage] = useState("");
  const [pending, setPending] = useState<"cart" | "wishlist" | null>(null);

  const [reviewOpen, setReviewOpen] = useState(false);
  const [reviewRating, setReviewRating] = useState(5);
  const [reviewText, setReviewText] = useState("");
  const [reviewErrors, setReviewErrors] = useState<Record<string, string[]>>(
    {},
  );
  const reviewFieldError = (name: string) => reviewErrors[name]?.[0];

  /* =======================================================
     VARIANT SELECTION
  ======================================================= */

  const selectedVariant =
    optionNames.length > 0
      ? variants.find((variant) =>
          optionNames.every(
            (name) => variant.options[name] === selection[name],
          ),
        )
      : undefined;

  // A variant product cannot be added to cart or wishlist until one variant is identified.
  const ready = optionNames.length === 0 || Boolean(selectedVariant);

  const optionValues = (name: string) => [
    ...new Set(
      variants.map((variant) => variant.options[name]).filter(Boolean),
    ),
  ];

  // Colour swatch: a mapped colour if we know the name, otherwise the variant's own photo,
  // otherwise null (rendered as a text chip) — never an invented colour.
  const swatchStyle = (
    name: string,
    value: string,
  ): React.CSSProperties | null => {
    const background = swatchBackground(value);
    if (background) return { background };
    const photo = variants.find((variant) => variant.options[name] === value)
      ?.images[0];
    return photo
      ? {
          backgroundImage: `url("${photo}")`,
          backgroundSize: "cover",
          backgroundPosition: "center",
        }
      : null;
  };

  const isSelectable = (name: string, value: string) =>
    variants.some(
      (variant) =>
        variant.options[name] === value &&
        optionNames.every(
          (other) =>
            other === name ||
            !selection[other] ||
            variant.options[other] === selection[other],
        ),
    );

  const images = selectedVariant?.images.length
    ? selectedVariant.images
    : product.images;
  const image = images[Math.min(activeImage, images.length - 1)];
  const isPlaceholder = image === fallbackImage;

  const price = selectedVariant?.price ?? product.price;
  const priceExTax = selectedVariant?.priceExTax ?? product.priceExTax;
  const basePriceExTax =
    selectedVariant?.basePriceExTax ?? product.basePriceExTax;
  const oldPrice = selectedVariant
    ? selectedVariant.oldPrice
    : product.oldPrice;
  const promotion =
    selectedVariant?.promotion ??
    (optionNames.length === 0 ? product.promotion : undefined);
  const stockStatus = selectedVariant?.stockStatus ?? product.stockStatus;
  const outOfStock = stockStatus === "out_of_stock";
  const disabled = !ready || outOfStock || price <= 0;

  const reviews = product.reviews || [];

  /* =======================================================
     ACTIONS
  ======================================================= */

  const handleAddToCart = async () => {
    setPending("cart");
    try {
      await addToCart(product, quantity, selectedVariant?.id);
      setCartMessage("Added to your cart.");
    } finally {
      setPending(null);
    }
  };

  const handleBuyNow = () => {
    if (disabled || pending) return;
    sessionStorage.setItem(
      STORAGE_KEY.BUY_NOW,
      JSON.stringify({
        productId: product.id,
        variantId: selectedVariant?.id,
        quantity,
        title: selectedVariant?.displayName || product.title,
        image,
        unitPrice: price,
        subtotal: basePriceExTax * quantity,
        discountAmount: Math.max(0, (basePriceExTax - priceExTax) * quantity),
        taxAmount: Math.max(0, (price - priceExTax) * quantity),
        lineTotal: price * quantity,
      }),
    );
    router.push("/checkout");
  };

  const handleWishlist = async () => {
    setPending("wishlist");
    try {
      await toggleWishlist(product.id, selectedVariant?.id);
    } finally {
      setPending(null);
    }
  };

  const saved = isInWishlist(product.id, selectedVariant?.id);

  return (
    <main className={styles.page}>
      <div className="container">
        <nav className={styles.breadcrumb}>
          <Link href="/">Home</Link>
          <span>/</span>
          <Link href="/shop">Shop</Link>
          {product.category && (
            <>
              <span>/</span>
              <span>{product.category}</span>
            </>
          )}
        </nav>

        <div className={styles.layout}>
          {/* =================================================
              GALLERY
          ================================================= */}

          <div className={styles.gallery}>
            <div
              className={`${styles.mainImage} ${isPlaceholder ? styles.mainImagePlaceholder : ""}`}
            >
              <Image
                src={image}
                alt={product.seo?.altText || product.title}
                fill
                priority
                sizes="(max-width: 900px) 100vw, 55vw"
                // The placeholder is a diagram with label text, not a photo: cropping it
                // (cover) like a real product photo cuts the text off, so letterbox it instead.
                className={isPlaceholder ? styles.placeholder : styles.cover}
                unoptimized
              />
            </div>

            {images.length > 1 && (
              <div className={styles.thumbnails}>
                {images.map((thumbnail, index) => (
                  <button
                    key={`${thumbnail}-${index}`}
                    type="button"
                    aria-label={`View image ${index + 1}`}
                    className={
                      index === activeImage ? styles.activeThumbnail : undefined
                    }
                    onClick={() => setActiveImage(index)}
                  >
                    <Image
                      src={thumbnail}
                      alt={`${product.seo?.altText || product.title} ${index + 1}`}
                      fill
                      sizes="90px"
                      className={styles.cover}
                      unoptimized
                    />
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* =================================================
              INFORMATION
          ================================================= */}

          <div className={styles.info}>
            {(product.brand || product.category) && (
              <p className="eyebrow">
                {[product.brand, product.category].filter(Boolean).join(" · ")}
              </p>
            )}

            <h1>{product.title}</h1>

            {product.rating ? (
              <p className={styles.rating}>
                <Star size={14} fill="currentColor" strokeWidth={0} />
                {product.rating.toFixed(1)}
                <span>({product.reviewsCount ?? reviews.length} reviews)</span>
              </p>
            ) : null}

            <div className={styles.priceRow}>
              <span
                className={`${styles.price} ${oldPrice || promotion ? styles.priceSale : ""}`}
              >
                {selectedVariant || optionNames.length === 0
                  ? price > 0
                    ? formatPrice(price)
                    : "Price unavailable"
                  : formatPriceRange(product.price, product.priceMax)}
              </span>

              {oldPrice && (
                <del className={styles.oldPrice}>{formatPrice(oldPrice)}</del>
              )}
            </div>

            {promotion && (
              <span className={styles.promotionBadge}>
                {promotion.name} · {promotion.percentOff}% off
              </span>
            )}

            {/* product_desc comes from the store's own backend (rich-text editor), not
                end-user input, so rendering it as HTML is the same trust boundary as any
                other admin-authored content on the site. */}
            {product.description && (
              <div
                className={styles.description}
                dangerouslySetInnerHTML={{ __html: product.description }}
              />
            )}

            {/* VARIANT SELECTORS */}

            {optionNames.map((name) => {
              const isColour = /colou?r/i.test(name);
              const label = name[0].toUpperCase() + name.slice(1);

              return (
                <div
                  className={styles.optionGroup}
                  key={name}
                  role="group"
                  aria-labelledby={`option-${name}`}
                >
                  <h2 id={`option-${name}`}>
                    {label}
                    {isColour && selection[name] && (
                      <span className={styles.selectedValue}>
                        {selection[name]}
                      </span>
                    )}
                  </h2>

                  <div className={styles.optionValues}>
                    {optionValues(name).map((value) => {
                      const selectable = isSelectable(name, value);
                      const active = selection[name] === value;
                      const swatch = isColour ? swatchStyle(name, value) : null;
                      const choose = () => {
                        setSelection((current) => ({
                          ...current,
                          [name]: value,
                        }));
                        setActiveImage(0);
                        setCartMessage("");
                      };

                      return swatch ? (
                        <button
                          key={value}
                          type="button"
                          className={`${styles.swatch} ${active ? styles.activeSwatch : ""}`}
                          aria-label={`${label}: ${value}${selectable ? "" : " (unavailable)"}`}
                          aria-pressed={active}
                          title={value}
                          disabled={!selectable}
                          onClick={choose}
                        >
                          <span className={styles.swatchFill} style={swatch} />
                        </button>
                      ) : (
                        <button
                          key={value}
                          type="button"
                          className={active ? styles.activeOption : undefined}
                          aria-pressed={active}
                          disabled={!selectable}
                          onClick={choose}
                        >
                          {value}
                          {!selectable && (
                            <span className="sr-only"> (unavailable)</span>
                          )}
                        </button>
                      );
                    })}
                  </div>
                </div>
              );
            })}

            {/* STOCK */}

            {(() => {
              const status = !ready
                ? { text: "Select an option to see availability", tone: "idle" }
                : outOfStock
                  ? { text: "Out of stock", tone: "out" }
                  : stockStatus === "low_stock"
                    ? { text: "Low stock", tone: "low" }
                    : stockStatus === "in_stock"
                      ? { text: "In stock", tone: "in" }
                      : null;
              return status ? (
                <p className={styles.stock} data-tone={status.tone}>
                  <span className={styles.stockDot} aria-hidden="true" />
                  {status.text}
                </p>
              ) : null;
            })()}

            {/* QUANTITY */}

            <div className={styles.optionGroup}>
              <h2 id="option-quantity">Quantity</h2>

              <div className={styles.quantity}>
                <button
                  type="button"
                  aria-label="Decrease quantity"
                  onClick={() =>
                    setQuantity((current) => Math.max(1, current - 1))
                  }
                >
                  <Minus size={14} />
                </button>

                <span>{quantity}</span>

                <button
                  type="button"
                  aria-label="Increase quantity"
                  onClick={() => setQuantity((current) => current + 1)}
                >
                  <Plus size={14} />
                </button>
              </div>
            </div>

            {/* ACTIONS */}

            <div className={styles.actions}>
              <Button
                type="button"
                variant="brand"
                size="xl"
                className={styles.addToCart}
                disabled={disabled || pending !== null}
                aria-busy={pending === "cart"}
                onClick={() => void handleAddToCart()}
              >
                {pending === "cart" ? (
                  <>
                    <LoaderCircle
                      className="button-spinner"
                      size={16}
                      aria-hidden="true"
                    />{" "}
                    Adding…
                  </>
                ) : ready ? (
                  "Add to cart"
                ) : (
                  "Select options"
                )}
              </Button>

              <Button
                type="button"
                variant="brandOutline"
                size="xl"
                className={styles.buyNow}
                disabled={disabled || pending !== null}
                onClick={handleBuyNow}
              >
                Buy now
              </Button>

              <button
                type="button"
                className={`${styles.wishlist} ${saved ? styles.savedWishlist : ""}`}
                disabled={!ready || pending !== null}
                aria-busy={pending === "wishlist"}
                aria-pressed={saved}
                aria-label={saved ? "Remove from wishlist" : "Add to wishlist"}
                onClick={() => void handleWishlist()}
              >
                {pending === "wishlist" ? (
                  <LoaderCircle
                    className="button-spinner"
                    size={20}
                    aria-hidden="true"
                  />
                ) : (
                  <Heart
                    size={20}
                    strokeWidth={1.5}
                    fill={saved ? "currentColor" : "none"}
                  />
                )}
              </button>
            </div>

            {cartMessage && (
              <p role="status" className={styles.cartMessage}>
                {cartMessage} <Link href="/cart">View cart</Link>
              </p>
            )}
          </div>
        </div>

        {/* =================================================
            REVIEWS
        ================================================= */}

        {/* SVG definition for half-star fill */}
        <svg width="0" height="0" style={{ position: "absolute" }}>
          <defs>
            <linearGradient id="half-star" x1="0" x2="100%" y1="0" y2="0">
              <stop offset="50%" stopColor="var(--color-star)" />
              <stop offset="50%" stopColor="transparent" />
            </linearGradient>
          </defs>
        </svg>

        <section className={styles.reviews}>
          <div className={styles.reviewsHeader}>
            <div>
              {product.rating ? (
                <div
                  className={styles.reviewStars}
                  style={{
                    marginBottom: "8px",
                    display: "flex",
                    alignItems: "center",
                  }}
                >
                  {Array.from({ length: 5 }).map((_, index) => {
                    const diff = (product.rating || 0) - index;
                    const fill =
                      diff >= 1
                        ? "var(--color-star)"
                        : diff > 0
                          ? "url(#half-star)"
                          : "none";
                    return (
                      <Star
                        key={index}
                        size={18}
                        fill={fill}
                        color="var(--color-star)"
                      />
                    );
                  })}
                </div>
              ) : null}
              <h2>Reviews ({product.reviewsCount ?? reviews.length})</h2>
            </div>

            {customer ? (
              <button
                type="button"
                className={styles.writeReview}
                onClick={() => setReviewOpen((open) => !open)}
              >
                Write a review
              </button>
            ) : (
              <Link
                href={`/auth?returnTo=${encodeURIComponent(`/product/${product.slug || product.id}`)}`}
                className={styles.writeReview}
              >
                Sign in to review
              </Link>
            )}
          </div>

          {reviewOpen && customer && (
            <form
              className={styles.reviewForm}
              noValidate
              onSubmit={async (event) => {
                event.preventDefault();
                setReviewErrors({});
                try {
                  const result = await storefrontRequest<{ message: string }>(
                    ENDPOINT.PRODUCTS.REVIEWS(product.id),
                    {
                      method: "POST",
                      body: JSON.stringify({
                        rating: reviewRating,
                        review: reviewText,
                      }),
                    },
                  );
                  toast.success(result.message);
                  setReviewText("");
                  setReviewOpen(false);
                  router.refresh();
                } catch (reason) {
                  if (reason instanceof StorefrontError)
                    setReviewErrors(reason.errors);
                  toast.error(
                    reason instanceof Error
                      ? reason.message
                      : "Review submission failed.",
                  );
                }
              }}
            >
              <div style={{ marginBottom: "1rem" }}>
                <span
                  style={{
                    display: "block",
                    marginBottom: "0.5rem",
                    fontWeight: 500,
                  }}
                >
                  Rating
                </span>
                <div style={{ display: "flex", gap: "0.25rem" }}>
                  {Array.from({ length: 5 }).map((_, index) => {
                    const diff = reviewRating - index;
                    const fill =
                      diff >= 1
                        ? "var(--color-star)"
                        : diff > 0
                          ? "url(#half-star)"
                          : "none";
                    return (
                      <div
                        key={index}
                        style={{ position: "relative", width: 24, height: 24 }}
                      >
                        <Star size={24} fill={fill} color="var(--color-star)" />
                        <div
                          style={{
                            position: "absolute",
                            top: 0,
                            left: 0,
                            width: "50%",
                            height: "100%",
                            cursor: "pointer",
                          }}
                          onClick={() => setReviewRating(index + 0.5)}
                        />
                        <div
                          style={{
                            position: "absolute",
                            top: 0,
                            right: 0,
                            width: "50%",
                            height: "100%",
                            cursor: "pointer",
                          }}
                          onClick={() => setReviewRating(index + 1)}
                        />
                      </div>
                    );
                  })}
                </div>
              </div>

              <label>
                Review
                <textarea
                  className={
                    reviewFieldError("review") ? styles.invalid : undefined
                  }
                  value={reviewText}
                  onChange={(event) => setReviewText(event.target.value)}
                  maxLength={1000}
                  required
                />
              </label>
              {reviewFieldError("review") && (
                <span className={styles.errorText}>
                  {reviewFieldError("review")}
                </span>
              )}

              <button type="submit">Submit review</button>
            </form>
          )}

          {reviews.length > 0 ? (
            <ul className={styles.reviewList}>
              {reviews.map((review) => (
                <li key={review.id}>
                  <div className={styles.reviewTop}>
                    <strong>{review.name}</strong>
                    <time dateTime={review.date}>
                      {formatDate(review.date)}
                    </time>
                  </div>

                  <div className={styles.reviewStars}>
                    {Array.from({ length: 5 }).map((_, index) => {
                      const diff = review.rating - index;
                      const fill =
                        diff >= 1
                          ? "var(--color-star)"
                          : diff > 0
                            ? "url(#half-star)"
                            : "none";
                      return (
                        <Star
                          key={index}
                          size={13}
                          fill={fill}
                          color="var(--color-star)"
                        />
                      );
                    })}
                  </div>

                  <p>{review.comment}</p>
                </li>
              ))}
            </ul>
          ) : (
            <p className={styles.noReviews}>No reviews yet.</p>
          )}
        </section>
      </div>
    </main>
  );
}
