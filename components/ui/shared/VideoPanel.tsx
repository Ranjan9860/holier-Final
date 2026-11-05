import BackgroundVideo from "./BackgroundVideo";

import styles from "./VideoPanel.module.css";

type Props = {
  mp4: string;
  poster: string;
  /** Describes the still for assistive tech; the film itself is decorative. */
  alt?: string;
  /** object-position for the crop, e.g. "50% 30%". */
  focus?: string;
  className?: string;
};

/**
 * Fills its parent with a poster still, and — on wide screens with motion allowed —
 * a muted looping film that loads and plays only while visible.
 */
export default function VideoPanel({
  mp4,
  poster,
  alt = "",
  focus = "50% 50%",
  className = "",
}: Props) {
  return (
    <div
      className={`${styles.panel} ${className}`}
      style={{ "--focus": focus } as React.CSSProperties}
    >
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        className={styles.poster}
        src={poster}
        alt={alt}
        loading="lazy"
        decoding="async"
      />
      <BackgroundVideo mp4={mp4} poster={poster} lazy className={styles.film} />
    </div>
  );
}
