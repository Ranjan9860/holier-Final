import fs from "node:fs";
import path from "node:path";
import Link from "next/link";

import { copy, image, link, video as cmsVideo, type CmsFields } from "@/lib/cms";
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

export default function Hero({ content }: { content?: CmsFields }) {
  const cmsFilm = cmsVideo(content?.campaign_film);
  const hasFilm = Boolean(cmsFilm?.poster) || (exists(VIDEO_MP4) && exists(VIDEO_POSTER));
  const filmPoster = cmsFilm?.poster || VIDEO_POSTER;
  const desktopSrc = image(content?.desktop_image)?.url ?? (exists(DESKTOP) ? DESKTOP : hasFilm ? filmPoster : null);
  const mobileSrc = image(content?.mobile_image)?.url ?? (exists(MOBILE) ? MOBILE : desktopSrc);
  const hasImage = Boolean(desktopSrc || mobileSrc);
  const video = hasFilm ? (cmsFilm?.url ?? VIDEO_MP4) : null;
  const webm = !cmsFilm && video && exists(VIDEO_WEBM) ? VIDEO_WEBM : null;
  const primary = link(content?.primary_button);
  const secondary = link(content?.secondary_button);
  const accent = copy(content, "heading_emphasis", "Every Layer.");
  // Landscape film frame used on a portrait phone crop: centre on the subject
  const croppedFromFilm = mobileSrc === filmPoster;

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
        <p className={styles.eyebrow}>{copy(content, "eyebrow", "The art of intimacy")}</p>
        <h1 id="hero-title" className={styles.title}>
          {copy(content, "heading", "Luxury, in")}
          {accent && (
            <>
              <br />
              <em>{accent}</em>
            </>
          )}
        </h1>
        <p className={styles.lead}>
          {copy(
            content,
            "lead",
            "Discover beautifully crafted intimate essentials designed to celebrate confidence, comfort and timeless femininity.",
          )}
        </p>

        <div className={styles.actions}>
          <Link href={primary?.url ?? "/shop"} className={styles.primary}>
            {primary?.label || "Explore Collection"}
          </Link>
          <Link href={secondary?.url ?? "/new-arrivals"} className={styles.secondary}>
            {secondary?.label || "New Arrivals"}
          </Link>
        </div>
      </div>
    </section>
  );
}
