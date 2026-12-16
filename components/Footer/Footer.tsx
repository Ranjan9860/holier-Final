import Image from "next/image";
import Link from "next/link";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faInstagram, faTiktok, faWhatsapp } from "@fortawesome/free-brands-svg-icons";
import { faEnvelope } from "@fortawesome/free-solid-svg-icons";

import { footerAccountLinks, footerShopLinks } from "@/data/footer";
import { buildCategoryTree, categoryPath } from "@/lib/catalog";
import { getGlobal, image, link, list, text, type CmsFields, type CmsLink } from "@/lib/cms";
import type { ApiCategory } from "@/types/api";

import styles from "./Footer.module.css";

const DEFAULT_STATEMENT =
  "Intimate essentials made to help you feel confident, comfortable and quietly extraordinary.";

const SOCIAL_ICONS = { instagram: faInstagram, tiktok: faTiktok, whatsapp: faWhatsapp, email: faEnvelope } as const;

const cmsLinks = (value: unknown): CmsLink[] =>
  list<CmsFields>(value).flatMap((row) => {
    const item = link(row.link);
    return item ? [item] : [];
  });

export default async function Footer({ categories = [] }: { categories?: ApiCategory[] }) {
  const [footer, social] = await Promise.all([getGlobal("footer"), getGlobal("social")]);
  const logo = image(footer?.brand?.logo);
  const statement = text(footer?.brand?.statement) || DEFAULT_STATEMENT;
  const shopLinks = footer ? cmsLinks(footer.shop_links?.links) : footerShopLinks.map((l) => ({ label: l.name, url: l.href }));
  const accountLinks = footer ? cmsLinks(footer.account_links?.links) : footerAccountLinks.map((l) => ({ label: l.name, url: l.href }));
  const copyright = footer ? text(footer.legal?.copyright) : `© ${new Date().getFullYear()} Holier. All rights reserved.`;
  const deliveryNote = footer ? text(footer.legal?.delivery_note) : "Discreet delivery across Nepal";
  const profiles = social
    ? list<CmsFields>(social.profiles?.links).flatMap((row) => {
        const page = link(row.page);
        return page ? [{ platform: text(row.platform), ...page }] : [];
      })
    : [
        { platform: "Instagram", label: "Holier on Instagram", url: "https://www.instagram.com/holierofficial" },
        { platform: "TikTok", label: "Holier on TikTok", url: "https://www.tiktok.com/@holierofficial" },
      ];

  const rootCategories = buildCategoryTree(categories);

  return (
    <footer className={styles.footer}>
      <div className={styles.inner}>
        <div className={styles.brand}>
          <Link href="/" className={styles.logo} aria-label="Holier — home">
            <Image src={logo?.url ?? "/image/holier-logo.png"} alt={logo?.alt || "Holier"} width={200} height={72} unoptimized={Boolean(logo)} />
          </Link>
          <p className={styles.statement}>
            {statement}
          </p>
          <div className={styles.social}>
            {profiles.map((profile) => {
              const icon = SOCIAL_ICONS[profile.platform.toLowerCase() as keyof typeof SOCIAL_ICONS];
              return (
                <a key={profile.url} href={profile.url} target="_blank" rel="noopener noreferrer" aria-label={profile.label || profile.platform}>
                  {icon ? <FontAwesomeIcon icon={icon} /> : profile.platform}
                </a>
              );
            })}
          </div>
        </div>

        <nav className={styles.column} aria-label="Shop">
          <h2>Shop</h2>
          <ul>
            {shopLinks.map((item) => (
              <li key={item.url}>
                <Link href={item.url}>{item.label}</Link>
              </li>
            ))}
          </ul>
        </nav>

        {rootCategories.length > 0 && (
          <nav className={styles.column} aria-label="Collections">
            <h2>Collections</h2>
            <ul>
              {rootCategories.slice(0, 6).map((category) => (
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
            {accountLinks.map((item) => (
              <li key={item.url}>
                <Link href={item.url}>{item.label}</Link>
              </li>
            ))}
          </ul>
        </nav>
      </div>

      <div className={styles.bottom}>
        {copyright && <p>{copyright}</p>}
        {deliveryNote && (
          <p className={styles.notes}>
            <span>{deliveryNote}</span>
          </p>
        )}
      </div>
    </footer>
  );
}
