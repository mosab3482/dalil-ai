"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import type { Dictionary, Locale } from "@/lib/i18n";
import type { SourceKind, SourceSummary } from "@/lib/kb/sources";
import { normalizeArabic } from "@/lib/text/normalize";
import { BackIcon, SearchIcon } from "./icons";
import styles from "./KnowledgePanel.module.css";

export interface HealthState {
  status: "checking" | "llm" | "offline";
  label?: string;
}

interface Props {
  t: Dictionary;
  locale: Locale;
  company: { name: string; tagline: string };
  sources: SourceSummary[];
  selectedId: string | null;
  citedIds: Set<string>;
  health: HealthState;
  onSelect: (id: string | null) => void;
}

const ORDER: SourceKind[] = ["product", "policy", "faq", "company"];
const fold = (s: string) => normalizeArabic(s.toLowerCase());

/** Renders knowledge-base text: "- " lines become a list, other lines paragraphs. */
function RecordText({ text }: { text: string }) {
  const blocks: Array<{ type: "p"; text: string } | { type: "ul"; items: string[] }> = [];
  for (const line of text.split("\n")) {
    if (!line.trim()) continue;
    const last = blocks.at(-1);
    if (line.startsWith("- ")) {
      if (last?.type === "ul") last.items.push(line.slice(2));
      else blocks.push({ type: "ul", items: [line.slice(2)] });
    } else {
      blocks.push({ type: "p", text: line });
    }
  }
  return (
    <div className={styles.recordText}>
      {blocks.map((b, i) =>
        b.type === "p" ? (
          <p key={i}>{b.text}</p>
        ) : (
          <ul key={i}>
            {b.items.map((item, j) => (
              <li key={j}>{item}</li>
            ))}
          </ul>
        ),
      )}
    </div>
  );
}

export function KnowledgePanel({ t, locale, company, sources, selectedId, citedIds, health, onSelect }: Props) {
  const [filter, setFilter] = useState("");
  const headingRef = useRef<HTMLHeadingElement>(null);
  const listRef = useRef<HTMLDivElement>(null);
  const lastSelected = useRef<string | null>(null);

  const title = (s: SourceSummary) => (locale === "ar" ? s.titleAr : s.title);
  const selected = sources.find((s) => s.id === selectedId) ?? null;

  useEffect(() => {
    if (selected) {
      lastSelected.current = selected.id;
      headingRef.current?.focus();
    } else if (lastSelected.current) {
      // Back in the index: return focus to the entry the user came from.
      listRef.current?.querySelector<HTMLButtonElement>(`[data-id="${lastSelected.current}"]`)?.focus();
    }
  }, [selected]);

  const groups = useMemo(() => {
    const q = fold(filter.trim());
    const visible = q
      ? sources.filter((s) => fold(`${s.title} ${s.titleAr} ${s.text} ${s.textAr}`).includes(q))
      : sources;
    return ORDER.map((kind) => ({ kind, items: visible.filter((s) => s.kind === kind) })).filter(
      (g) => g.items.length > 0,
    );
  }, [filter, sources]);

  return (
    <div className={styles.panel}>
      <div className={styles.company}>
        <h2>{company.name}</h2>
        <p>{company.tagline}</p>
      </div>

      {selected ? (
        <article className={styles.record} aria-labelledby="record-title">
          <button type="button" className="btn" onClick={() => onSelect(null)}>
            <BackIcon size={16} />
            {t.backToIndex}
          </button>
          <p className={styles.kind}>
            {t.groups[selected.kind]}
            {citedIds.has(selected.id) && <span> · {t.citedHere}</span>}
          </p>
          <h3 id="record-title" ref={headingRef} tabIndex={-1}>
            {title(selected)}
          </h3>
          <RecordText text={locale === "ar" ? selected.textAr : selected.text} />
        </article>
      ) : (
        <div className={styles.index} ref={listRef}>
          <div className={styles.filter}>
            <SearchIcon size={16} />
            <input
              type="search"
              value={filter}
              onChange={(e) => setFilter(e.target.value)}
              placeholder={t.filterPlaceholder}
              aria-label={t.filterPlaceholder}
              dir="auto"
            />
          </div>
          <p className={styles.count} aria-live="polite">
            {t.entries(groups.reduce((n, g) => n + g.items.length, 0))}
          </p>
          {groups.length === 0 && <p className={styles.empty}>{t.noMatches}</p>}
          {groups.map((group) => (
            <section key={group.kind} className={styles.group} aria-labelledby={`group-${group.kind}`}>
              <h3 id={`group-${group.kind}`}>{t.groups[group.kind]}</h3>
              <ul>
                {group.items.map((s) => (
                  <li key={s.id}>
                    <button type="button" data-id={s.id} onClick={() => onSelect(s.id)}>
                      <span>{title(s)}</span>
                      {citedIds.has(s.id) && (
                        <span className={styles.cited}>
                          <span className="visually-hidden">{t.citedHere}</span>
                        </span>
                      )}
                    </button>
                  </li>
                ))}
              </ul>
            </section>
          ))}
        </div>
      )}

      <p className={styles.status} data-status={health.status} role="status">
        <span className={styles.dot} aria-hidden="true" />
        {health.status === "llm" && health.label
          ? t.status.llm(health.label)
          : health.status === "offline"
            ? t.status.offline
            : t.status.checking}
      </p>
    </div>
  );
}
