import Link from "next/link";

import ProductCard from "@/components/ProductCard/ProductCard";
import VideoPanel from "@/components/ui/shared/VideoPanel";
import { copy, link, text, video, type CmsFields } from "@/lib/cms";
import type { Product } from "@/types/product";

import styles from "./Edit.module.css";

/** Two-column editorial: a tall film on one side, a curated 2×2 of real products on the other. */
export default function Edit({ products, content }: { products: Product[]; content?: CmsFields }) {
  if (products.length === 0) return null;

  const film = video(content?.film);
  const cta = link(content?.link);
  const accent = copy(content, "heading_emphasis", "slow mornings.");

  return (
    <section className={styles.edit} id="edit" aria-labelledby="edit-title">
      <div className={styles.film}>
        <VideoPanel
          mp4={film?.url ?? "/video/home-page/satin-morning.mp4"}
          poster={film?.poster || "/video/home-page/satin-morning-poster.jpg"}
          alt={film?.title ?? "A woman in a black satin robe resting on a white bed in soft morning light"}
          focus={text(content?.film_focus) || "50% 35%"}
        />
      </div>

      <div className={styles.shop}>
        <header className={styles.head}>
          <p className="eyebrow">{copy(content, "eyebrow", "The new edit")}</p>
          <h2 id="edit-title" className={styles.title}>
            {copy(content, "heading", "Soft light,")} {accent && <em>{accent}</em>}
          </h2>
          <Link href={cta?.url ?? "/new-arrivals"} className={styles.link}>
            {cta?.label || "Shop the edit"}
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
