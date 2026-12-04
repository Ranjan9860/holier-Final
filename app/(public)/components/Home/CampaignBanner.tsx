import Link from "next/link";

import { copy, link, text, video, type CmsFields } from "@/lib/cms";
import VideoPanel from "@/components/ui/shared/VideoPanel";

import styles from "./CampaignBanner.module.css";

/** Full-bleed cinematic interlude between shopping areas. */
export default function CampaignBanner({ content }: { content?: CmsFields }) {
  const film = video(content?.film);
  const cta = link(content?.button);
  const accent = copy(content, "heading_emphasis", "Extraordinary.");

  return (
    <section
      className={styles.banner}
      id="campaign"
      aria-labelledby="campaign-title"
    >
      <VideoPanel
        mp4={film?.url ?? "/video/home-page/studio-light.mp4"}
        poster={film?.poster || "/video/home-page/studio-light-poster.jpg"}
        alt={film?.title ?? "A woman seated in a single shaft of warm studio light"}
        focus={text(content?.film_focus) || "30% 40%"}
      />

      <div className={styles.content}>
        <p className={styles.eyebrow}>{copy(content, "eyebrow", "The studio collection")}</p>
        <h2 id="campaign-title" className={styles.title}>
          {copy(content, "heading", "A Little More")} {accent && <em>{accent}</em>}
        </h2>
        <Link href={cta?.url ?? "/shop"} className={styles.cta}>
          {cta?.label || "Explore the collection"}
        </Link>
      </div>
    </section>
  );
}
