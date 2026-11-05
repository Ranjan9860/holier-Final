import fs from "node:fs";
import path from "node:path";
import Link from "next/link";

import BackgroundVideo from "@/components/ui/shared/BackgroundVideo";

import styles from "./Hero.module.css";

/*
  Campaign imagery — drop these two files into /public/image/hero/ and the hero
  switches from its typographic composition to the full campaign layout:
    hero-desktop.webp  2400×1200 (2:1)   model/product on the RIGHT, negative space on the LEFT
    hero-mobile.webp   1080×1350 (4:5)   subject in the upper 60%, soft negative space below
  Campaign film (desktop only), in /public/video/:
    hero-section.mp4   the film
    hero-poster.jpg    first frame — shown until the film plays, on phones, and with reduced motion
    hero-section.webm  optional smaller VP9 version
  Dedicated stills (above) take priority over the poster when present.
  Focal points are set independently in Hero.module.css (--hero-focus-desktop / -mobile).
*/
const DESKTOP = "/image/hero/hero-desktop.webp";
const MOBILE = "/image/hero/hero-mobile.webp";
const VIDEO_MP4 = "/video/hero-section.mp4";
const VIDEO_WEBM = "/video/hero-section.webm";
const VIDEO_POSTER = "/video/hero-poster.jpg";

const exists = (publicPath: string) => fs.existsSync(path.join(process.cwd(), "public", publicPath));

export default function Hero() {
  const hasFilm = exists(VIDEO_MP4) && exists(VIDEO_POSTER);
  const desktopSrc = exists(DESKTOP) ? DESKTOP : hasFilm ? VIDEO_POSTER : null;
  const mobileSrc = exists(MOBILE) ? MOBILE : desktopSrc;
  const hasImage = Boolean(desktopSrc || mobileSrc);
  const video = hasFilm ? VIDEO_MP4 : null;
  const webm = video && exists(VIDEO_WEBM) ? VIDEO_WEBM : null;
  // Landscape film frame used on a portrait phone crop: centre on the subject
  const croppedFromFilm = mobileSrc === VIDEO_POSTER;

  return (
    <section className={styles.hero} data-has-image={hasImage} data-film-crop={croppedFromFilm} aria-labelledby="hero-title">
      {hasImage && (
        <div className={styles.media}>
          <picture>
            {desktopSrc && <source media="(min-width: 768px)" srcSet={desktopSrc} />}
            {/* Decorative: the headline carries the meaning */}
            <img
              className={styles.image}
              src={(mobileSrc ?? desktopSrc)!}
              alt=""
              fetchPriority="high"
              decoding="async"
            />
          </picture>
          {video && <BackgroundVideo mp4={video} webm={webm} poster={desktopSrc!} className={styles.video} />}
        </div>
      )}

      <div className={styles.content}>
        <p className={styles.eyebrow}>The art of intimacy</p>
        <h1 id="hero-title" className={styles.title}>
          Luxury, in
          <br />
          <em>Every Layer.</em>
        </h1>
        <p className={styles.lead}>
          Discover beautifully crafted intimate essentials designed to celebrate confidence, comfort and timeless
          femininity.
        </p>

        <div className={styles.actions}>
          <Link href="/shop" className={styles.primary}>
            Explore Collection
          </Link>
          <Link href="/new-arrivals" className={styles.secondary}>
            New Arrivals
          </Link>
        </div>
      </div>
    </section>
  );
}
