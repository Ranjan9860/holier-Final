import type { Metadata } from "next";
import Link from "next/link";
import styles from "../status.module.css";

export const metadata: Metadata = {
  title: "Access denied | Holier",
  robots: { index: false, follow: false },
};

export default function ForbiddenPage() {
  return (
    <main className={styles.notFound}>
      <div className={styles.notFoundContent}>
        <h1>Access denied</h1>
        <p>Your account doesn&apos;t have permission to view this page.</p>
        <div className={styles.actions}>
          <Link href="/" className={styles.primaryAction}>Home</Link>
          <Link href="/shop" className={styles.secondaryAction}>Shop products</Link>
        </div>
      </div>
    </main>
  );
}
