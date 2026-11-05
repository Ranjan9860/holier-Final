import Link from "next/link";

import VideoPanel from "@/components/ui/shared/VideoPanel";

import styles from "./CampaignBanner.module.css";

/** Full-bleed cinematic interlude between shopping areas. */
export default function CampaignBanner() {
  return (
    <section
      className={styles.banner}
      id="campaign"
      aria-labelledby="campaign-title"
    >
      <VideoPanel
        mp4="/video/home-page/studio-light.mp4"
        poster="/video/home-page/studio-light-poster.jpg"
        alt="A woman seated in a single shaft of warm studio light"
        focus="30% 40%"
      />

      <div className={styles.content}>
        <p className={styles.eyebrow}>The studio collection</p>
        <h2 id="campaign-title" className={styles.title}>
          A Little More <em>Extraordinary.</em>
        </h2>
        <Link href="/shop" className={styles.cta}>
          Explore the collection
        </Link>
      </div>
    </section>
  );
}
