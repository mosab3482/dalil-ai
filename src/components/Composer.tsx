"use client";

import { useEffect, useRef, useState, type FormEvent, type KeyboardEvent } from "react";
import type { Dictionary, Locale } from "@/lib/i18n";
import { detectLanguage } from "@/lib/text/normalize";
import { SendIcon, StopIcon } from "./icons";
import styles from "./Composer.module.css";

const MAX = 2_000;

interface Props {
  t: Dictionary;
  locale: Locale;
  busy: boolean;
  onSend: (text: string) => void;
  onStop: () => void;
  autoFocus?: boolean;
}

export function Composer({ t, locale, busy, onSend, onStop, autoFocus }: Props) {
  const [value, setValue] = useState("");
  const ref = useRef<HTMLTextAreaElement>(null);

  // Grow with the content up to a cap, then scroll inside the field.
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = `${Math.min(el.scrollHeight, 220)}px`;
  }, [value]);

  function submit(event?: FormEvent) {
    event?.preventDefault();
    const text = value.trim();
    if (!text || busy || text.length > MAX) return;
    onSend(text);
    setValue("");
  }

  function onKeyDown(event: KeyboardEvent<HTMLTextAreaElement>) {
    if (event.key === "Enter" && !event.shiftKey && !event.nativeEvent.isComposing) {
      event.preventDefault();
      submit();
    }
  }

  const left = MAX - value.length;

  return (
    <form className={styles.form} onSubmit={submit}>
      <label htmlFor="dalil-input" className="visually-hidden">
        {t.inputLabel}
      </label>
      <div className={styles.field}>
        <textarea
          id="dalil-input"
          ref={ref}
          rows={1}
          dir="auto"
          lang={value.trim() ? detectLanguage(value) : locale}
          value={value}
          maxLength={MAX + 200}
          placeholder={t.inputPlaceholder}
          onChange={(e) => setValue(e.target.value)}
          onKeyDown={onKeyDown}
          aria-describedby="dalil-input-hint"
          autoFocus={autoFocus}
          enterKeyHint="send"
        />
        {busy ? (
          <button type="button" className={styles.action} onClick={onStop} aria-label={t.stop} title={t.stop}>
            <StopIcon />
          </button>
        ) : (
          <button
            type="submit"
            className={styles.action}
            data-primary=""
            disabled={!value.trim() || left < 0}
            aria-label={t.send}
            title={t.send}
          >
            <SendIcon />
          </button>
        )}
      </div>
      <p id="dalil-input-hint" className={styles.hint}>
        {left < 300 ? <span data-warn={left < 0 || undefined}>{t.charsLeft(left)}</span> : <span className={styles.keys}>{t.inputHint}</span>}
      </p>
    </form>
  );
}
