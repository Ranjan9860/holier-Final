import { getGlobal, text } from "@/lib/cms";

import styles from "./AnnouncementBar.module.css";

const FALLBACK = "Complimentary discreet delivery across Nepal";

export default async function AnnouncementBar() {
  const header = await getGlobal("header");
  const message = header ? text(header.announcement?.message) : FALLBACK;
  if (!message) return null;

  return (
    <div className={styles.bar} role="region" aria-label="Announcement">
      <p>{message}</p>
    </div>
  );
}
