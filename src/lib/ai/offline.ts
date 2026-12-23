import type {
  LanguageModelV4,
  LanguageModelV4CallOptions,
  LanguageModelV4Prompt,
  LanguageModelV4StreamPart,
} from "@ai-sdk/provider";
import { simulateReadableStream } from "ai";
import type { KnowledgeBase } from "../kb/schema";
import { searchSources } from "../kb/search";
import type { Source } from "../kb/sources";
import { detectLanguage } from "../text/normalize";

const usage = {
  inputTokens: { total: 0, noCache: 0, cacheRead: undefined, cacheWrite: undefined },
  outputTokens: { total: 0, text: 0, reasoning: undefined },
};

function lastUserText(prompt: LanguageModelV4Prompt): string {
  for (let i = prompt.length - 1; i >= 0; i--) {
    const message = prompt[i];
    if (message?.role !== "user") continue;
    return message.content
      .map((part) => (part.type === "text" ? part.text : ""))
      .join(" ")
      .trim();
  }
  return "";
}

/**
 * Splits "How much is Fiber 300, and how long does installation take?" into
 * its questions. Arabic joins questions with a "و" glued to the next question
 * word ("وكم", "وهل"), so that is a boundary too.
 */
export function splitQuestions(question: string): string[] {
  return question
    .split(/\s*(?:\band\b|\balso\b|[,;?!؟،؛])\s*|\s+و(?=كم|هل|متى|كيف|ماذا|ما |أين|اين|لماذا)/i)
    .map((part) => part.trim())
    .filter((part) => part.length > 0);
}

const MAX_SOURCES = 3;
/** A sub-question must match this well before it earns its own paragraph. */
const PART_MIN_SCORE = 3;

function pickSources(question: string, sources: Source[]): Source[] {
  const [best] = searchSources(question, sources, { limit: 1, minScore: 1.5 });
  if (!best) return [];

  const picked = [best.source];
  const parts = splitQuestions(question);
  if (parts.length < 2) return picked;

  for (const part of parts) {
    if (picked.length >= MAX_SOURCES) break;
    const [top] = searchSources(part, sources, { limit: 1, minScore: PART_MIN_SCORE });
    if (top && !picked.includes(top.source)) picked.push(top.source);
  }
  return picked;
}

export function composeOfflineAnswer(question: string, kb: KnowledgeBase, sources: Source[]): string {
  const lang = detectLanguage(question);
  const c = kb.company;
  const picked = pickSources(question, sources);

  if (picked.length === 0) {
    return lang === "ar"
      ? `لم أجد إجابة لهذا السؤال في قاعدة معرفة ${c.short_name_ar}. تواصل مع فريق الدعم على ${c.contact.support_email} أو اتصل على \u200e${c.contact.phone}.`
      : `I couldn't find that in ${c.short_name}'s knowledge base. Please contact ${c.contact.support_email} or call ${c.contact.phone}.`;
  }

  const intro =
    lang === "ar"
      ? picked.length > 1
        ? "_المساعد يعمل الآن دون نموذج ذكاء اصطناعي، وهذه أقرب المعلومات من قاعدة المعرفة:_"
        : "_المساعد يعمل الآن دون نموذج ذكاء اصطناعي، وهذه أقرب معلومة من قاعدة المعرفة:_"
      : picked.length > 1
        ? "_The AI model is unavailable right now, so here are the closest matches from the knowledge base:_"
        : "_The AI model is unavailable right now, so here is the closest match from the knowledge base:_";

  const paragraphs = picked.map((s) => {
    const body = lang === "ar" ? (s.excerptAr ?? s.textAr) : (s.excerpt ?? s.text);
    return `${body} [${s.id}]`;
  });
  return [intro, ...paragraphs].join("\n\n");
}

function chunk(text: string): string[] {
  return text.match(/\S+\s*/g) ?? [text];
}

/**
 * Last link of the failover chain. It needs no network and no API key: it
 * answers with the best-matching knowledge-base entry, so the assistant keeps
 * working (and end-to-end tests stay deterministic) when every LLM is down.
 */
export function createOfflineModel({
  kb,
  sources,
  chunkDelayMs = 12,
}: {
  kb: KnowledgeBase;
  sources: Source[];
  chunkDelayMs?: number;
}): LanguageModelV4 {
  const answer = (options: LanguageModelV4CallOptions) =>
    composeOfflineAnswer(lastUserText(options.prompt), kb, sources);

  return {
    specificationVersion: "v4",
    provider: "dalil.offline",
    modelId: "knowledge-search",
    supportedUrls: {},

    async doGenerate(options) {
      return {
        content: [{ type: "text", text: answer(options) }],
        finishReason: { unified: "stop", raw: undefined },
        usage,
        warnings: [],
      };
    },

    async doStream(options) {
      const words = chunk(answer(options));
      const chunks: LanguageModelV4StreamPart[] = [
        { type: "stream-start", warnings: [] },
        { type: "text-start", id: "offline" },
        ...words.map((delta): LanguageModelV4StreamPart => ({ type: "text-delta", id: "offline", delta })),
        { type: "text-end", id: "offline" },
        { type: "finish", finishReason: { unified: "stop", raw: undefined }, usage },
      ];
      return { stream: simulateReadableStream({ chunks, chunkDelayInMs: chunkDelayMs }) };
    },
  };
}
