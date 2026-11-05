import Link from "next/link";

import ProductCard from "@/components/ProductCard/ProductCard";
import VideoPanel from "@/components/ui/shared/VideoPanel";
import type { Product } from "@/types/product";

import styles from "./Edit.module.css";

/** Two-column editorial: a tall film on one side, a curated 2×2 of real products on the other. */
export default function Edit({ products }: { products: Product[] }) {
  if (products.length === 0) return null;

  return (
    <section className={styles.edit} id="edit" aria-labelledby="edit-title">
      <div className={styles.film}>
        <VideoPanel
          mp4="/video/home-page/satin-morning.mp4"
          poster="/video/home-page/satin-morning-poster.jpg"
          alt="A woman in a black satin robe resting on a white bed in soft morning light"
          focus="50% 35%"
        />
      </div>

      <div className={styles.shop}>
        <header className={styles.head}>
          <p className="eyebrow">The new edit</p>
          <h2 id="edit-title" className={styles.title}>
            Soft light, <em>slow mornings.</em>
          </h2>
          <Link href="/new-arrivals" className={styles.link}>
            Shop the edit
          </Link>
        </header>

        <div className={styles.grid}>
          {products.map((product) => (
            <ProductCard key={product.id} product={product} isNew />
          ))}
        </div>
      </div>
    </section>
  );
}
