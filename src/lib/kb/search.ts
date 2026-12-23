import { tokenize } from "../text/normalize";
import type { Source } from "./sources";

export interface SearchResult {
  source: Source;
  score: number;
  /** Query terms (after normalisation) that this source contains. */
  matched: string[];
}

interface IndexedSource {
  source: Source;
  terms: Set<string>;
  titleTerms: Set<string>;
  length: number;
}

interface Index {
  docs: IndexedSource[];
  idf: Map<string, number>;
  avgLength: number;
}

const cache = new WeakMap<Source[], Index>();

/**
 * Some intents have an obvious home. "How much is Fiber 300?" should land on
 * the product page with the price list, and "What is your phone number?" on
 * the contact page, not on an FAQ that happens to mention the same words, so
 * sources of that kind get a modest boost.
 */
const INTENT_HOME: Record<string, { kind: Source["kind"]; boost: number }> = {
  "#price": { kind: "product", boost: 1.5 },
  "#contact": { kind: "company", boost: 1.5 },
};

function buildIndex(sources: Source[]): Index {
  const docs = sources.map((source) => {
    const titleTokens = tokenize(`${source.title} ${source.titleAr}`);
    const bodyTokens = tokenize(`${source.text} ${source.textAr}`);
    return {
      source,
      terms: new Set([...titleTokens, ...bodyTokens]),
      titleTerms: new Set(titleTokens),
      length: titleTokens.length + bodyTokens.length,
    };
  });

  const df = new Map<string, number>();
  for (const doc of docs) for (const t of doc.terms) df.set(t, (df.get(t) ?? 0) + 1);

  const idf = new Map<string, number>();
  for (const [term, count] of df) idf.set(term, Math.log(1 + (docs.length - count + 0.5) / (count + 0.5)));

  const avgLength = docs.reduce((sum, d) => sum + d.length, 0) / Math.max(docs.length, 1);
  return { docs, idf, avgLength };
}

/**
 * Lexical search over the knowledge base, tuned for short support questions in
 * Arabic or English. Scores are BM25-like: rare terms count more, title hits
 * count extra, and long sections are slightly penalised.
 */
export function searchSources(
  query: string,
  sources: Source[],
  { limit = 5, minScore = 1 }: { limit?: number; minScore?: number } = {},
): SearchResult[] {
  let index = cache.get(sources);
  if (!index) {
    index = buildIndex(sources);
    cache.set(sources, index);
  }

  const queryTerms = [...new Set(tokenize(query))];
  if (queryTerms.length === 0) return [];

  const homes = queryTerms.flatMap((t) => INTENT_HOME[t] ?? []);

  const results: SearchResult[] = [];
  for (const doc of index.docs) {
    let score = 0;
    const matched: string[] = [];
    for (const term of queryTerms) {
      if (!doc.terms.has(term)) continue;
      const weight = index.idf.get(term) ?? 0;
      score += doc.titleTerms.has(term) ? weight * 1.8 : weight;
      matched.push(term);
    }
    if (score === 0) continue;
    for (const home of homes) if (doc.source.kind === home.kind) score *= home.boost;
    const lengthPenalty = Math.sqrt(0.6 + 0.4 * (doc.length / index.avgLength));
    results.push({ source: doc.source, score: score / lengthPenalty, matched });
  }

  return results
    .filter((r) => r.score >= minScore)
    .sort((a, b) => b.score - a.score)
    .slice(0, limit);
}
