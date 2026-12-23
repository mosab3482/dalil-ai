import type {
  LanguageModelV4,
  LanguageModelV4CallOptions,
  LanguageModelV4StreamPart,
  LanguageModelV4StreamResult,
} from "@ai-sdk/provider";

export interface ChainEntry {
  /** Stable id such as `google:gemini-flash-latest`. */
  id: string;
  /** Human-readable label shown in the UI. */
  label: string;
  provider: string;
  model: LanguageModelV4;
}

export interface FallbackHooks {
  onAttemptError?: (entry: ChainEntry, error: unknown) => void;
  onSelected?: (entry: ChainEntry) => void;
}

/** Parts that mean the model has started answering: past this point we commit. */
const COMMIT_PARTS = new Set<LanguageModelV4StreamPart["type"]>([
  "text-delta",
  "reasoning-delta",
  "tool-input-start",
  "tool-call",
  "finish",
]);

type Peeked =
  | { ok: true; stream: ReadableStream<LanguageModelV4StreamPart> }
  | { ok: false; error: unknown };

/**
 * Reads a stream until the model either produces output or reports an error.
 * Free tiers often accept the request and then fail with a quota error inside
 * the stream; catching that here lets us still fail over to the next model.
 */
async function peek(stream: ReadableStream<LanguageModelV4StreamPart>): Promise<Peeked> {
  const reader = stream.getReader();
  const buffered: LanguageModelV4StreamPart[] = [];

  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    if (value.type === "error") {
      await reader.cancel().catch(() => {});
      return { ok: false, error: value.error };
    }
    buffered.push(value);
    if (COMMIT_PARTS.has(value.type)) break;
  }

  return {
    ok: true,
    stream: new ReadableStream<LanguageModelV4StreamPart>({
      start(controller) {
        for (const part of buffered) controller.enqueue(part);
      },
      async pull(controller) {
        const { done, value } = await reader.read();
        if (done) controller.close();
        else controller.enqueue(value);
      },
      cancel(reason) {
        return reader.cancel(reason);
      },
    }),
  };
}

const isAbort = (error: unknown) =>
  error instanceof Error && (error.name === "AbortError" || error.name === "TimeoutError");

/**
 * A language model that tries each model in order and uses the first one that
 * answers. Rate limits, outages and retired model ids on one provider fall
 * through to the next instead of reaching the user.
 */
export function createFallbackModel(entries: ChainEntry[], hooks: FallbackHooks = {}): LanguageModelV4 {
  if (entries.length === 0) throw new Error("createFallbackModel needs at least one model");

  return {
    specificationVersion: "v4",
    provider: "dalil.fallback",
    modelId: entries.map((e) => e.id).join(" > "),
    supportedUrls: {},

    async doGenerate(options: LanguageModelV4CallOptions) {
      let lastError: unknown;
      for (const entry of entries) {
        try {
          const result = await entry.model.doGenerate(options);
          hooks.onSelected?.(entry);
          return result;
        } catch (error) {
          if (isAbort(error) || options.abortSignal?.aborted) throw error;
          hooks.onAttemptError?.(entry, error);
          lastError = error;
        }
      }
      throw lastError;
    },

    async doStream(options: LanguageModelV4CallOptions): Promise<LanguageModelV4StreamResult> {
      let lastError: unknown;
      for (const entry of entries) {
        try {
          const result = await entry.model.doStream(options);
          const peeked = await peek(result.stream);
          if (!peeked.ok) throw peeked.error;
          hooks.onSelected?.(entry);
          return { ...result, stream: peeked.stream };
        } catch (error) {
          if (isAbort(error) || options.abortSignal?.aborted) throw error;
          hooks.onAttemptError?.(entry, error);
          lastError = error;
        }
      }
      throw lastError;
    },
  };
}
