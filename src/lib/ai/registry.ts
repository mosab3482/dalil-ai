import { createGoogle } from "@ai-sdk/google";
import { createGroq } from "@ai-sdk/groq";
import type { KnowledgeBase } from "../kb/schema";
import type { Source } from "../kb/sources";
import type { ChainEntry } from "./fallback";
import { createOfflineModel } from "./offline";

export type ProviderId = "google" | "groq";

/**
 * Default order: Gemini Flash for quality, Flash-Lite when Flash hits its free
 * quota, then Groq on a different vendor entirely. The `-latest` aliases move
 * to new models automatically, so the defaults do not rot when ids retire.
 */
export const DEFAULT_MODELS =
  "google:gemini-flash-latest,google:gemini-flash-lite-latest,groq:openai/gpt-oss-120b";

const KEY_ENV: Record<ProviderId, string> = {
  google: "GOOGLE_GENERATIVE_AI_API_KEY",
  groq: "GROQ_API_KEY",
};

const PROVIDER_LABEL: Record<ProviderId, string> = {
  google: "Gemini",
  groq: "Groq",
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
  const build = ({ provider, modelId, apiKey }: ResolvedModel) =>
    provider === "google" ? createGoogle({ apiKey })(modelId) : createGroq({ apiKey })(modelId);

  const entries: ChainEntry[] = resolveChainConfig(env).map((spec) => ({
    id: `${spec.provider}:${spec.modelId}`,
    label: `${PROVIDER_LABEL[spec.provider]} · ${spec.modelId}`,
    provider: spec.provider,
    model: build(spec),
  }));

  entries.push({
    id: OFFLINE_ENTRY_ID,
    label: "Offline knowledge search",
    provider: "offline",
    model: createOfflineModel({ kb, sources }),
  });

  return entries;
}
