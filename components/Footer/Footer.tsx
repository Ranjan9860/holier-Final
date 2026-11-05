import Image from "next/image";
import Link from "next/link";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faInstagram, faTiktok } from "@fortawesome/free-brands-svg-icons";

import { footerAccountLinks, footerShopLinks } from "@/data/footer";
import { categoryPath } from "@/lib/catalog";
import type { ApiCategory } from "@/types/api";

import styles from "./Footer.module.css";

export default function Footer({ categories = [] }: { categories?: ApiCategory[] }) {
  return (
    <footer className={styles.footer}>
      <div className={styles.inner}>
        <div className={styles.brand}>
          <Link href="/" className={styles.logo} aria-label="Holier — home">
            <Image src="/image/holier-logo.png" alt="Holier" width={200} height={72} />
          </Link>
          <p className={styles.statement}>
            Intimate essentials made to help you feel confident, comfortable and quietly extraordinary.
          </p>
          <div className={styles.social}>
            <a href="https://www.instagram.com/holierofficial" target="_blank" rel="noopener noreferrer" aria-label="Holier on Instagram">
              <FontAwesomeIcon icon={faInstagram} />
            </a>
            <a href="https://www.tiktok.com/@holierofficial" target="_blank" rel="noopener noreferrer" aria-label="Holier on TikTok">
              <FontAwesomeIcon icon={faTiktok} />
            </a>
          </div>
        </div>

        <nav className={styles.column} aria-label="Shop">
          <h2>Shop</h2>
          <ul>
            {footerShopLinks.map((link) => (
              <li key={link.href}>
                <Link href={link.href}>{link.name}</Link>
              </li>
            ))}
          </ul>
        </nav>

        {categories.length > 0 && (
          <nav className={styles.column} aria-label="Collections">
            <h2>Collections</h2>
            <ul>
              {categories.slice(0, 6).map((category) => (
                <li key={category.id}>
                  <Link href={categoryPath(category)}>{category.category_name}</Link>
                </li>
              ))}
            </ul>
          </nav>
        )}

        <nav className={styles.column} aria-label="Your account">
          <h2>Your Account</h2>
          <ul>
            {footerAccountLinks.map((link) => (
              <li key={link.href}>
                <Link href={link.href}>{link.name}</Link>
              </li>
            ))}
          </ul>
        </nav>
      </div>

      <div className={styles.bottom}>
        <p>© {new Date().getFullYear()} Holier. All rights reserved.</p>
        <p className={styles.notes}>
          <span>Discreet delivery across Nepal</span>
          <span aria-hidden="true">·</span>
          <span>Secure payment with eSewa</span>
        </p>
      </div>
    </footer>
  );
}
