"use client";

import { useEffect, useRef, useState } from "react";

import styles from "./BackgroundVideo.module.css";

type Props = {
  mp4: string;
  webm?: string | null;
  /** Still shown until the video can play — and kept for mobile / reduced motion. */
  poster: string;
  className?: string;
  /** Below-the-fold: download and play only while on screen, pause when scrolled away. */
  lazy?: boolean;
};

/**
 * Decorative looping video. It only downloads and plays on screens ≥768px with motion
 * allowed, and fades in over the poster image once it can actually play.
 */
export default function BackgroundVideo({
  mp4,
  webm,
  poster,
  className = "",
  lazy = false,
}: Props) {
  const ref = useRef<HTMLVideoElement>(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const video = ref.current;
    if (!video) return;
    if (
      !window.matchMedia(
        "(min-width: 768px) and (prefers-reduced-motion: no-preference)",
      ).matches
    )
      return;

    const start = () => {
      video.preload = "auto";
      if (video.readyState === 0) video.load();
      void video.play().catch(() => {});
    };

    if (!lazy) {
      start();
      return;
    }

    const observer = new IntersectionObserver(
      ([entry]) => (entry.isIntersecting ? start() : video.pause()),
      { rootMargin: "200px" },
    );
    observer.observe(video);
    return () => observer.disconnect();
  }, [lazy]);

  return (
    <video
      ref={ref}
      className={`${styles.video} ${ready ? styles.ready : ""} ${className}`}
      poster={poster}
      muted
      loop
      playsInline
      preload="none"
      aria-hidden="true"
      tabIndex={-1}
      onCanPlay={() => setReady(true)}
    >
      {webm && <source src={webm} type="video/webm" />}
      <source src={mp4} type="video/mp4" />
    </video>
  );
}
