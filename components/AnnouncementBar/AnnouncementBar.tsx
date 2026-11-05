import styles from "./AnnouncementBar.module.css";

export default function AnnouncementBar() {
  return (
    <div className={styles.bar} role="region" aria-label="Announcement">
      <p>Complimentary discreet delivery across Nepal</p>
    </div>
  );
}
