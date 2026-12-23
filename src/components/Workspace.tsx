"use client";

import { useChat } from "@ai-sdk/react";
import { DefaultChatTransport } from "ai";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { linkCitations } from "@/lib/ai/citations";
import type { DalilMessage } from "@/lib/chat-types";
import { LOCALE_COOKIE, dictionaries, type Dictionary, type Locale } from "@/lib/i18n";
import type { SourceSummary } from "@/lib/kb/sources";
import { site } from "@/lib/site";
import { AboutDialog } from "./AboutDialog";
import { Composer } from "./Composer";
import { DalilMark } from "./DalilMark";
import { BookIcon, CloseIcon, CodeIcon, InfoIcon, PlusIcon, RetryIcon } from "./icons";
import { KnowledgePanel, type HealthState } from "./KnowledgePanel";
import { Message } from "./Message";
import styles from "./Workspace.module.css";

export interface WorkspaceProps {
  locale: Locale;
  company: { name: string; shortName: string; tagline: string };
  assistantName: string;
  sources: SourceSummary[];
  variant?: "full" | "embed";
}

const STORAGE_KEY = "dalil:conversation";

function errorText(error: Error | undefined, t: Dictionary): string | null {
  if (!error) return null;
  const message = error.message ?? "";
  try {
    const code = (JSON.parse(message) as { error?: string }).error;
    if (code && code in t.errors) return t.errors[code as keyof Dictionary["errors"]];
  } catch {
    /* not JSON */
  }
  if (message in t.errors) return t.errors[message as keyof Dictionary["errors"]];
  if (/fetch|network|load failed/i.test(message)) return t.errors.network;
  return t.errors.server_error;
}

const textOf = (m: DalilMessage) => m.parts.map((p) => (p.type === "text" ? p.text : "")).join("");

export function Workspace({ locale, company, assistantName, sources, variant = "full" }: WorkspaceProps) {
  const t = dictionaries[locale];
  const router = useRouter();
  const [transport] = useState(() => new DefaultChatTransport<DalilMessage>({ api: "/api/chat" }));
  const { messages, sendMessage, status, stop, regenerate, setMessages, error, clearError } = useChat<DalilMessage>({
    id: "dalil",
    transport,
  });
  const busy = status === "submitted" || status === "streaming";

  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [panelOpen, setPanelOpen] = useState(false);
  const [health, setHealth] = useState<HealthState>({ status: "checking" });
  const aboutRef = useRef<HTMLDialogElement>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const stickToBottom = useRef(true);
  const restored = useRef(false);

  const sourcesById = useMemo(() => new Map(sources.map((s) => [s.id, s])), [sources]);
  const citedIds = useMemo(() => {
    const ids = new Set<string>();
    for (const m of messages) {
      if (m.role !== "assistant") continue;
      for (const id of linkCitations(textOf(m), (x) => sourcesById.has(x)).ids) ids.add(id);
    }
    return ids;
  }, [messages, sourcesById]);

  // Which model is configured, for the status line.
  useEffect(() => {
    const controller = new AbortController();
    fetch("/api/health", { signal: controller.signal })
      .then((r) => r.json() as Promise<{ mode: string; models: Array<{ label: string }> }>)
      .then((h) => setHealth(h.mode === "llm" ? { status: "llm", label: h.models[0]?.label } : { status: "offline" }))
      .catch(() => {});
    return () => controller.abort();
  }, []);

  // Keep the conversation across reloads and language switches in this tab.
  useEffect(() => {
    try {
      const saved = sessionStorage.getItem(STORAGE_KEY);
      if (saved) setMessages(JSON.parse(saved) as DalilMessage[]);
    } catch {
      /* storage unavailable or corrupt: start fresh */
    }
    restored.current = true;
  }, [setMessages]);

  useEffect(() => {
    if (!restored.current || status !== "ready") return;
    try {
      if (messages.length) sessionStorage.setItem(STORAGE_KEY, JSON.stringify(messages.slice(-30)));
      else sessionStorage.removeItem(STORAGE_KEY);
    } catch {
      /* ignore quota errors */
    }
  }, [messages, status]);

  // Follow the answer while it streams, unless the reader scrolled up.
  useEffect(() => {
    const el = scrollRef.current;
    if (el && stickToBottom.current) el.scrollTop = el.scrollHeight;
  }, [messages, status]);

  useEffect(() => {
    if (!panelOpen) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setPanelOpen(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [panelOpen]);

  const send = useCallback(
    (text: string) => {
      clearError();
      stickToBottom.current = true;
      void sendMessage({ text });
    },
    [clearError, sendMessage],
  );

  function newChat() {
    void stop();
    setMessages([]);
    clearError();
    setSelectedId(null);
    document.getElementById("dalil-input")?.focus();
  }

  function cite(id: string) {
    setSelectedId(id);
    setPanelOpen(true);
  }

  function switchLocale() {
    const next: Locale = locale === "ar" ? "en" : "ar";
    document.cookie = `${LOCALE_COOKIE}=${next}; path=/; max-age=31536000; samesite=lax`;
    // A ?lang= in the address (the embed always has one) outranks the cookie,
    // so it has to change too or the switch would do nothing.
    // A full navigation, because <html lang dir> lives in the root layout,
    // which a client-side search-param change does not re-render. The
    // conversation survives in sessionStorage.
    const url = new URL(window.location.href);
    if (url.searchParams.has("lang")) {
      url.searchParams.set("lang", next);
      window.location.replace(url);
    } else {
      router.refresh();
    }
  }

  const lastAssistantIndex = messages.findLastIndex((m) => m.role === "assistant");
  const problem = errorText(error, t);
  const selected = selectedId ? sourcesById.get(selectedId) : undefined;
  const isEmbed = variant === "embed";

  return (
    <div className={styles.shell} data-variant={variant}>
      <a href="#dalil-input" className="skip-link">
        {t.inputLabel}
      </a>

      <header className={styles.header}>
        <div className={styles.brand}>
          <DalilMark size={26} />
          <span className={styles.wordmark}>{locale === "ar" ? "دليل" : "Dalil"}</span>
          <span className={styles.context}>
            {isEmbed ? (
              company.name
            ) : (
              <>
                {t.demoFor} <strong>{company.name}</strong>
                <span className={styles.fictional}> · {t.fictional}</span>
              </>
            )}
          </span>
        </div>

        <nav className={styles.actions} aria-label="Dalil">
          {!isEmbed && (
            <button
              type="button"
              className={`btn ${styles.knowledgeToggle}`}
              onClick={() => setPanelOpen(true)}
              aria-controls="knowledge"
              aria-expanded={panelOpen}
            >
              <BookIcon size={16} />
              <span className={styles.label}>{t.knowledge}</span>
            </button>
          )}
          <button type="button" className="btn" onClick={newChat} disabled={messages.length === 0 && !busy}>
            <PlusIcon size={16} />
            <span className={styles.label}>{t.newChat}</span>
          </button>
          {!isEmbed && (
            <>
              <button type="button" className="btn" onClick={() => aboutRef.current?.showModal()}>
                <InfoIcon size={16} />
                <span className={styles.label}>{t.about}</span>
              </button>
              <a
                className="btn"
                data-variant="icon"
                href={site.repoUrl}
                target="_blank"
                rel="noopener noreferrer"
                aria-label={t.sourceCode}
                title={t.sourceCode}
              >
                <CodeIcon size={18} />
              </a>
            </>
          )}
          <button
            type="button"
            className="btn"
            data-variant="outline"
            onClick={switchLocale}
            lang={locale === "ar" ? "en" : "ar"}
            aria-label={t.switchLanguageLabel}
          >
            {t.switchLanguage}
          </button>
          {isEmbed && (
            <button
              type="button"
              className="btn"
              data-variant="icon"
              aria-label={t.close}
              onClick={() => window.parent.postMessage({ type: "dalil:close" }, "*")}
            >
              <CloseIcon />
            </button>
          )}
        </nav>
      </header>

      <div className={styles.body}>
        {!isEmbed && (
          <>
            <aside id="knowledge" className={styles.panel} data-open={panelOpen} aria-label={t.knowledge}>
              <button
                type="button"
                className={`btn ${styles.panelClose}`}
                data-variant="icon"
                onClick={() => setPanelOpen(false)}
                aria-label={t.closeKnowledge}
              >
                <CloseIcon />
              </button>
              <KnowledgePanel
                t={t}
                locale={locale}
                company={{ name: company.name, tagline: company.tagline }}
                sources={sources}
                selectedId={selectedId}
                citedIds={citedIds}
                health={health}
                onSelect={setSelectedId}
              />
            </aside>
            <div className={styles.scrim} data-open={panelOpen} onClick={() => setPanelOpen(false)} aria-hidden="true" />
          </>
        )}

        <main className={styles.main}>
          <div
            className={styles.scroll}
            ref={scrollRef}
            onScroll={(e) => {
              const el = e.currentTarget;
              stickToBottom.current = el.scrollHeight - el.scrollTop - el.clientHeight < 96;
            }}
          >
            <div className={styles.column}>
              {messages.length === 0 ? (
                <section className={styles.empty} aria-labelledby="empty-title">
                  <h1 id="empty-title">{t.emptyTitle(company.shortName)}</h1>
                  <p>{t.emptyBody}</p>
                  <ul className={styles.suggestions}>
                    {t.suggestions.map((s) => (
                      <li key={s}>
                        <button type="button" onClick={() => send(s)}>
                          {s}
                        </button>
                      </li>
                    ))}
                  </ul>
                </section>
              ) : (
                <div className={styles.thread}>
                  <h1 className="visually-hidden">{t.conversationTitle(assistantName)}</h1>
                  {messages.map((m, i) => (
                    <Message
                      key={m.id}
                      message={m}
                      locale={locale}
                      t={t}
                      assistantName={assistantName}
                      sourcesById={sourcesById}
                      streaming={busy && i === messages.length - 1 && m.role === "assistant"}
                      canRetry={!busy && i === lastAssistantIndex}
                      onRetry={() => void regenerate()}
                      onCite={cite}
                    />
                  ))}
                  {status === "submitted" && (
                    <p className={styles.thinking}>
                      <span className={styles.pulse} aria-hidden="true" />
                      {t.thinking}
                    </p>
                  )}
                </div>
              )}
              <p className="visually-hidden" role="status">
                {status === "submitted" ? t.thinking : ""}
              </p>
            </div>
          </div>

          <div className={styles.dock}>
            <div className={styles.column}>
              {problem && (
                <div className={styles.error} role="alert">
                  <span>{problem}</span>
                  <button type="button" className="btn" onClick={() => void regenerate()}>
                    <RetryIcon size={16} />
                    {t.retry}
                  </button>
                </div>
              )}
              <Composer t={t} locale={locale} busy={busy} onSend={send} onStop={() => void stop()} autoFocus={!isEmbed} />
            </div>
          </div>
        </main>
      </div>

      {isEmbed && selected && (
        <div className={styles.sheet} role="dialog" aria-modal="false" aria-labelledby="sheet-title">
          <div className={styles.sheetHead}>
            <h2 id="sheet-title">{locale === "ar" ? selected.titleAr : selected.title}</h2>
            <button type="button" className="btn" data-variant="icon" onClick={() => setSelectedId(null)} aria-label={t.close}>
              <CloseIcon />
            </button>
          </div>
          <p className={styles.sheetText}>{locale === "ar" ? selected.textAr : selected.text}</p>
        </div>
      )}

      {!isEmbed && <AboutDialog ref={aboutRef} t={t} />}
    </div>
  );
}
