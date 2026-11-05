import VideoPanel from "@/components/ui/shared/VideoPanel";

import styles from "./Benefits.module.css";

const PROMISES = [
  { numeral: "i", title: "Discreet delivery, nationwide", text: "Plain, unmarked packaging, sent to every corner of Nepal." },
  { numeral: "ii", title: "Quality you can feel", text: "Soft, considered fabrics and finishing, made to be worn often." },
  { numeral: "iii", title: "Guidance on fit", text: "Clear sizing help, so choosing feels easy and certain." },
  { numeral: "iv", title: "Entirely private", text: "Your details and your orders stay your own." },
];

export default function Benefits() {
  return (
    <section className={styles.section} id="benefits" aria-labelledby="benefits-title">
      <div className={styles.film}>
        <VideoPanel
          mp4="/video/home-page/fabric-closeup.mp4"
          poster="/video/home-page/fabric-closeup-poster.jpg"
          alt="Close-up of soft fabric against skin"
          focus="25% 45%"
        />
      </div>

      <div className={styles.body}>
        <p className="eyebrow">Our promise</p>
        <h2 id="benefits-title" className={styles.title}>
          A quieter way <em>to shop.</em>
        </h2>

        <ol className={styles.list}>
          {PROMISES.map(({ numeral, title, text }) => (
            <li key={numeral} className={styles.item}>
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
