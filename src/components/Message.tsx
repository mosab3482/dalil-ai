"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { linkCitations } from "@/lib/ai/citations";
import type { DalilMessage } from "@/lib/chat-types";
import type { Dictionary, Locale } from "@/lib/i18n";
import type { SourceSummary } from "@/lib/kb/sources";
import { detectLanguage } from "@/lib/text/normalize";
import { CheckIcon, CopyIcon, RetryIcon } from "./icons";
import { Markdown } from "./Markdown";
import styles from "./Message.module.css";

interface Props {
  message: DalilMessage;
  locale: Locale;
  t: Dictionary;
  assistantName: string;
  sourcesById: Map<string, SourceSummary>;
  streaming: boolean;
  canRetry: boolean;
  onRetry: () => void;
  onCite: (id: string) => void;
}

const textOf = (message: DalilMessage) =>
  message.parts.map((p) => (p.type === "text" ? p.text : "")).join("");

export function Message({ message, locale, t, assistantName, sourcesById, streaming, canRetry, onRetry, onCite }: Props) {
  const [copied, setCopied] = useState(false);
  const text = textOf(message);
  // The message's own language, which can differ from the interface's.
  const lang = text ? detectLanguage(text) : locale;

  const { markdown, ids } = useMemo(
    () => linkCitations(text, (id) => sourcesById.has(id), { streaming }),
    [text, sourcesById, streaming],
  );
  const numbers = useMemo(() => new Map(ids.map((id, i) => [id, i + 1])), [ids]);

  // While one answer streams, the others must not re-parse their Markdown on
  // every token. The parent's onCite changes identity each render, so it is
  // read through a ref instead of being a dependency.
  const onCiteRef = useRef(onCite);
  useEffect(() => {
    onCiteRef.current = onCite;
  });
  const body = useMemo(
    () => (
      <Markdown
        markdown={markdown}
        citationNumbers={numbers}
        onCite={(id) => onCiteRef.current(id)}
        citeLabel={(n, id) => {
          const s = sourcesById.get(id);
          return `${t.sources} ${n}: ${s ? (locale === "ar" ? s.titleAr : s.title) : id}`;
        }}
      />
    ),
    [markdown, numbers, sourcesById, t, locale],
  );

  if (message.role === "user") {
    return (
      <div className={styles.user}>
        <span className="visually-hidden">{t.you}: </span>
        <p dir="auto" lang={lang}>
          {text}
        </p>
      </div>
    );
  }

  const title = (id: string) => {
    const s = sourcesById.get(id);
    return s ? (locale === "ar" ? s.titleAr : s.title) : id;
  };
  const meta = message.metadata;

  async function copy() {
    // Copy the readable answer, not the internal citation ids.
    const plain = text.replace(/\s?\[(?:company|product|policy|faq)\.[a-z0-9-]+(?:\s*,\s*[^\]]+)?\]/g, "");
    await navigator.clipboard.writeText(plain);
    setCopied(true);
    setTimeout(() => setCopied(false), 1600);
  }

  return (
    <article className={styles.assistant} aria-busy={streaming}>
      <h2 className={styles.author}>{assistantName}</h2>

      <div className={styles.body} dir="auto" lang={lang}>
        {body}
      </div>

      {!streaming && ids.length > 0 && (
        <section className={styles.sources} aria-label={t.sources}>
          <h3 className={styles.sourcesTitle}>{t.sources}</h3>
          <ol>
            {ids.map((id, i) => (
              <li key={id}>
                <button type="button" onClick={() => onCite(id)}>
                  <span className={styles.sourceNumber}>{i + 1}</span>
                  <span>{title(id)}</span>
                </button>
              </li>
            ))}
          </ol>
        </section>
      )}

      {!streaming && (
        <footer className={styles.footer}>
          {meta?.offline ? (
            <span className={styles.meta}>{t.offlineNote}</span>
          ) : meta?.model ? (
            <span className={styles.meta}>
              {t.answeredBy} {meta.model}
              {meta.latencyMs ? ` · ${(meta.latencyMs / 1000).toFixed(1)}s` : ""}
              {meta.fallbackFrom?.length ? ` · ${t.failedOver}` : ""}
            </span>
          ) : null}
          <span className={styles.actions}>
            <button type="button" className="btn" data-variant="icon" onClick={copy} aria-label={copied ? t.copied : t.copy} title={copied ? t.copied : t.copy}>
              {copied ? <CheckIcon size={16} /> : <CopyIcon size={16} />}
            </button>
            {canRetry && (
              <button type="button" className="btn" data-variant="icon" onClick={onRetry} aria-label={t.retry} title={t.retry}>
                <RetryIcon size={16} />
              </button>
            )}
          </span>
        </footer>
      )}
    </article>
  );
}
