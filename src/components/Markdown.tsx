"use client";

import { memo } from "react";
import ReactMarkdown, { type Components } from "react-markdown";
import remarkGfm from "remark-gfm";
import styles from "./Message.module.css";

interface Props {
  markdown: string;
  citationNumbers: Map<string, number>;
  onCite: (id: string) => void;
  citeLabel: (n: number, id: string) => string;
}

/**
 * Renders model output as Markdown without raw HTML (react-markdown never
 * evaluates HTML), and turns `#cite-<id>` links into citation buttons.
 */
export const Markdown = memo(function Markdown({ markdown, citationNumbers, onCite, citeLabel }: Props) {
  const components: Components = {
    a({ href, children }) {
      if (href?.startsWith("#cite-")) {
        const id = href.slice("#cite-".length);
        const n = citationNumbers.get(id) ?? Number(children);
        return (
          <button type="button" className={styles.cite} onClick={() => onCite(id)} aria-label={citeLabel(n, id)}>
            {n}
          </button>
        );
      }
      const safe = href && /^(https?:|mailto:|tel:)/i.test(href) ? href : undefined;
      return (
        <a href={safe} target="_blank" rel="noopener noreferrer">
          {children}
        </a>
      );
    },
    table({ children }) {
      return (
        <div className={styles.tableWrap}>
          <table>{children}</table>
        </div>
      );
    },
  };

  return (
    <ReactMarkdown remarkPlugins={[remarkGfm]} components={components} skipHtml>
      {markdown}
    </ReactMarkdown>
  );
});
