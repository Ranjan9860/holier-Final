import { copy, list, text, video, type CmsFields } from "@/lib/cms";
import VideoPanel from "@/components/ui/shared/VideoPanel";

import styles from "./Benefits.module.css";

const NUMERALS = ["i", "ii", "iii", "iv", "v", "vi", "vii", "viii", "ix", "x"];

const PROMISES = [
  { numeral: "i", title: "Discreet delivery, nationwide", text: "Plain, unmarked packaging, sent to every corner of Nepal." },
  { numeral: "ii", title: "Quality you can feel", text: "Soft, considered fabrics and finishing, made to be worn often." },
  { numeral: "iii", title: "Guidance on fit", text: "Clear sizing help, so choosing feels easy and certain." },
  { numeral: "iv", title: "Entirely private", text: "Your details and your orders stay your own." },
];

export default function Benefits({ content }: { content?: CmsFields }) {
  const film = video(content?.film);
  const accent = copy(content, "heading_emphasis", "to shop.");
  const promises = content
    ? list<CmsFields>(content.promises).map((row, i) => ({ numeral: NUMERALS[i] ?? String(i + 1), title: text(row.title), text: text(row.text) }))
    : PROMISES;

  return (
    <section className={styles.section} id="benefits" aria-labelledby="benefits-title">
      <div className={styles.film}>
        <VideoPanel
          mp4={film?.url ?? "/video/home-page/fabric-closeup.mp4"}
          poster={film?.poster || "/video/home-page/fabric-closeup-poster.jpg"}
          alt={film?.title ?? "Close-up of soft fabric against skin"}
          focus={text(content?.film_focus) || "25% 45%"}
        />
      </div>

      <div className={styles.body}>
        <p className="eyebrow">{copy(content, "eyebrow", "Our promise")}</p>
        <h2 id="benefits-title" className={styles.title}>
          {copy(content, "heading", "A quieter way")} {accent && <em>{accent}</em>}
        </h2>

        <ol className={styles.list}>
          {promises.map(({ numeral, title, text }, i) => (
            <li key={i} className={styles.item}>
              <span className={styles.numeral} aria-hidden="true">
                {numeral}
              </span>
              <div>
                <h3>{title}</h3>
                <p>{text}</p>
              </div>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
