import fs from "node:fs";
import path from "node:path";
import Link from "next/link";
import type { ReactNode } from "react";

import BackgroundVideo from "@/components/ui/shared/BackgroundVideo";
import styles from "./CategoryBanner.module.css";

/*
  Campaign media per landing page, looked up by slug in /public/image/categories/<slug>/ :
    banner-desktop.webp   2400×1200   (negative space on the left for the title)
    banner-mobile.webp    1080×1350   (4:5 portrait crop)
    banner.mp4 / banner.webm   optional muted loop (desktop only, uses banner-desktop.webp as poster)
  Missing files are simply skipped — the banner falls back to a typographic panel,
  never to unrelated imagery. Slugs: new-arrivals, sale, shop, or any category slug.
*/
const BASE = "/image/categories";
const exists = (p: string) => fs.existsSync(path.join(process.cwd(), "public", p));

type Crumb = { name: string; href?: string };
type CategoryLink = { name: string; href: string };

type Props = {
  slug: string;
  title: string;
  eyebrow?: string;
  description?: ReactNode;
  breadcrumb?: Crumb[];
  subcategories?: CategoryLink[];
};

export default function CategoryBanner({
  slug,
  title,
  eyebrow = "Collection",
  description,
  breadcrumb = [],
  subcategories = [],
}: Props) {
  const safe = slug.replace(/[^a-z0-9-_]/gi, "");
  const dir = `${BASE}/${safe}`;
  const desktop = exists(`${dir}/banner-desktop.webp`) ? `${dir}/banner-desktop.webp` : null;
  const mobile = exists(`${dir}/banner-mobile.webp`) ? `${dir}/banner-mobile.webp` : null;
  const video = exists(`${dir}/banner.mp4`) ? `${dir}/banner.mp4` : null;
  const webm = exists(`${dir}/banner.webm`) ? `${dir}/banner.webm` : null;
  const hasMedia = Boolean(desktop || mobile);

  return (
    <section className={styles.banner} data-has-media={hasMedia} aria-labelledby="banner-title">
      {hasMedia && (
        <div className={styles.media}>
          <picture>
            {desktop && <source media="(min-width: 768px)" srcSet={desktop} />}
            <img className={styles.image} src={(mobile ?? desktop)!} alt="" fetchPriority="high" decoding="async" />
          </picture>
          {video && desktop && <BackgroundVideo mp4={video} webm={webm} poster={desktop} className={styles.video} />}
        </div>
      )}

      <div className={styles.content}>
        {breadcrumb.length > 0 && (
          <nav className={styles.breadcrumb} aria-label="Breadcrumb">
            <ol>
              {breadcrumb.map((crumb) => (
                <li key={crumb.name}>
                  {crumb.href ? <Link href={crumb.href}>{crumb.name}</Link> : crumb.name}
                </li>
              ))}
              <li aria-current="page">{title}</li>
            </ol>
          </nav>
        )}
        <p className={styles.eyebrow}>{eyebrow}</p>
        <h1 id="banner-title" className={styles.title}>
          {title}
        </h1>
        {description && <p className={styles.description}>{description}</p>}
        {subcategories.length > 0 && (
          <nav className={styles.subcategories} aria-label={`Shop ${title} by category`}>
            <span className={styles.subcategoriesLabel}>Shop by category</span>
            <ul>
              {subcategories.map((category) => (
                <li key={category.href}>
                  <Link href={category.href}>{category.name}</Link>
                </li>
              ))}
            </ul>
          </nav>
        )}
      </div>
    </section>
  );
}
