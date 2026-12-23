"use client";

import type { Ref } from "react";
import type { Dictionary } from "@/lib/i18n";
import { site } from "@/lib/site";
import { CloseIcon, CodeIcon } from "./icons";
import styles from "./AboutDialog.module.css";

export function AboutDialog({ t, ref }: { t: Dictionary; ref: Ref<HTMLDialogElement> }) {
  return (
    <dialog
      ref={ref}
      className={styles.dialog}
      aria-labelledby="about-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) e.currentTarget.close();
      }}
    >
      <div className={styles.inner}>
        <header className={styles.head}>
          <h2 id="about-title">{t.aboutTitle}</h2>
          <form method="dialog">
            <button className="btn" data-variant="icon" aria-label={t.close}>
              <CloseIcon />
            </button>
          </form>
        </header>
        <p>{t.aboutIntro}</p>
        <ol className={styles.steps}>
          {t.aboutSteps.map((step) => (
            <li key={step}>{step}</li>
          ))}
        </ol>
        <p className={styles.note}>{t.aboutDemo}</p>
        <div className={styles.stack}>
          <h3>{t.aboutStack}</h3>
          <ul>
            {site.stack.map((name) => (
              <li key={name}>
                <bdi>{name}</bdi>
              </li>
            ))}
          </ul>
        </div>
        <a className="btn" data-variant="outline" href={site.repoUrl} target="_blank" rel="noopener noreferrer">
          <CodeIcon size={16} />
          {t.sourceCode}
        </a>
      </div>
    </dialog>
  );
}
