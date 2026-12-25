import { createGoogle } from "@ai-sdk/google";
import { createGroq } from "@ai-sdk/groq";
import type { LanguageModelV4 } from "@ai-sdk/provider";
import { createOpenRouter } from "@openrouter/ai-sdk-provider";
import type { KnowledgeBase } from "../kb/schema";
import type { Source } from "../kb/sources";
import type { ChainEntry } from "./fallback";
import { createOfflineModel } from "./offline";

export type ProviderId = "google" | "groq" | "openrouter";

/**
 * Default order: Gemini Flash-Lite first, because its free quota is the most
 * generous and it answers in a few seconds; Flash when Flash-Lite runs out
 * (on many free projects Flash has little or no quota, so leading with it
 * cost every answer a 10 s timeout); Groq on a different vendor; then a free
 * Gemma model through OpenRouter. The `-latest` aliases move to new models automatically, so the
 * Gemini defaults do not rot when ids retire. If OpenRouter retires the Gemma
 * id, that link fails and the chain moves on to offline search.
 */
export const DEFAULT_MODELS = [
  "google:gemini-flash-lite-latest",
  "google:gemini-flash-latest",
  "groq:openai/gpt-oss-120b",
  "openrouter:google/gemma-4-31b-it:free",
].join(",");

const KEY_ENV: Record<ProviderId, string> = {
  google: "GOOGLE_GENERATIVE_AI_API_KEY",
  groq: "GROQ_API_KEY",
  openrouter: "OPENROUTER_API_KEY",
};

const PROVIDER_LABEL: Record<ProviderId, string> = {
  google: "Gemini",
  groq: "Groq",
  openrouter: "OpenRouter",
};

const FACTORY: Record<ProviderId, (apiKey: string, modelId: string) => LanguageModelV4> = {
  google: (apiKey, modelId) => createGoogle({ apiKey })(modelId),
  groq: (apiKey, modelId) => createGroq({ apiKey })(modelId),
  openrouter: (apiKey, modelId) => createOpenRouter({ apiKey }).chat(modelId),
};

export interface ModelSpec {
  provider: ProviderId;
  modelId: string;
}

export interface ResolvedModel extends ModelSpec {
  apiKey: string;
}

type Env = Record<string, string | undefined>;

export function parseModelList(value: string): ModelSpec[] {
  return value
    .split(",")
    .map((item) => item.trim())
    .flatMap((item): ModelSpec[] => {
      const separator = item.indexOf(":");
      if (separator <= 0) return [];
      const provider = item.slice(0, separator);
      const modelId = item.slice(separator + 1).trim();
      if (!modelId || !(provider in KEY_ENV)) return [];
      return [{ provider: provider as ProviderId, modelId }];
    });
}

export function resolveChainConfig(env: Env): ResolvedModel[] {
  return parseModelList(env.AI_MODELS?.trim() || DEFAULT_MODELS).flatMap((spec) => {
    const apiKey = env[KEY_ENV[spec.provider]]?.trim();
    return apiKey ? [{ ...spec, apiKey }] : [];
  });
}

export const OFFLINE_ENTRY_ID = "offline:knowledge-search";

export function createChain(env: Env, kb: KnowledgeBase, sources: Source[]): ChainEntry[] {
  const entries: ChainEntry[] = resolveChainConfig(env).map((spec) => ({
    id: `${spec.provider}:${spec.modelId}`,
    label: `${PROVIDER_LABEL[spec.provider]} · ${spec.modelId}`,
    provider: spec.provider,
    model: FACTORY[spec.provider](spec.apiKey, spec.modelId),
  }));

  entries.push({
    id: OFFLINE_ENTRY_ID,
    label: "Offline knowledge search",
    provider: "offline",
    model: createOfflineModel({ kb, sources }),
  });

  return entries;
}
