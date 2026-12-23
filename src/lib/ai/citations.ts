const ID = "(?:company|product|policy|faq)\\.[a-z0-9-]+";
const GROUP = new RegExp(`(\\s?)\\[(${ID}(?:\\s*,\\s*${ID})*)\\](?!\\()`, "g");
const PARTIAL_AT_END = /\s?\[(?:[a-z]+(?:\.[a-z0-9-]*)?)?$/;

export interface LinkedCitations {
  /** Markdown where each citation became a numbered `#cite-<id>` link. */
  markdown: string;
  /** Cited source ids in order of first appearance. */
  ids: string[];
}

/**
 * The model cites sources as `[faq.trial]` or `[faq.trial, policy.refunds]`.
 * This turns them into numbered links the UI renders as chips, and drops ids
 * that are not in the knowledge base so a made-up citation never shows.
 */
export function linkCitations(
  text: string,
  isKnown: (id: string) => boolean,
  { streaming = false }: { streaming?: boolean } = {},
): LinkedCitations {
  const ids: string[] = [];
  const numberFor = (id: string) => {
    let index = ids.indexOf(id);
    if (index === -1) index = ids.push(id) - 1;
    return index + 1;
  };

  let markdown = text.replace(GROUP, (_match, space: string, group: string) => {
    const known = group
      .split(",")
      .map((id) => id.trim())
      .filter(isKnown);
    if (known.length === 0) return "";
    return space + known.map((id) => `[${numberFor(id)}](#cite-${id})`).join("");
  });

  if (streaming) {
    const partial = markdown.match(PARTIAL_AT_END);
    if (partial) markdown = markdown.slice(0, partial.index) + (partial[0].startsWith(" ") ? " " : "");
  }

  return { markdown, ids };
}
