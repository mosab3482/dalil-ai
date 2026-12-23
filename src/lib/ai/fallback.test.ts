import { APICallError, simulateReadableStream, streamText } from "ai";
import { MockLanguageModelV4 } from "ai/test";
import { describe, expect, it, vi } from "vitest";
import { createFallbackModel, type ChainEntry } from "./fallback";

const usage = {
  inputTokens: { total: 1, noCache: 1, cacheRead: undefined, cacheWrite: undefined },
  outputTokens: { total: 1, text: 1, reasoning: undefined },
};

function textModel(text: string) {
  return new MockLanguageModelV4({
    doStream: async () => ({
      stream: simulateReadableStream({
        chunks: [
          { type: "stream-start", warnings: [] },
          { type: "text-start", id: "t" },
          { type: "text-delta", id: "t", delta: text },
          { type: "text-end", id: "t" },
          { type: "finish", finishReason: { unified: "stop", raw: undefined }, usage },
        ],
      }),
    }),
  });
}

function rateLimitedModel() {
  return new MockLanguageModelV4({
    doStream: async () => {
      throw new APICallError({
        message: "Resource exhausted",
        url: "https://example.test",
        requestBodyValues: {},
        statusCode: 429,
        isRetryable: true,
      });
    },
  });
}

function earlyStreamErrorModel() {
  return new MockLanguageModelV4({
    doStream: async () => ({
      stream: simulateReadableStream({
        chunks: [
          { type: "stream-start", warnings: [] },
          { type: "error", error: new Error("quota exceeded") },
        ],
      }),
    }),
  });
}

const entry = (id: string, model: MockLanguageModelV4): ChainEntry => ({
  id,
  label: id,
  provider: id.split(":")[0] ?? id,
  model,
});

async function run(entries: ChainEntry[], hooks?: Parameters<typeof createFallbackModel>[1]) {
  const result = streamText({
    model: createFallbackModel(entries, hooks),
    prompt: "hi",
    maxRetries: 0,
  });
  return await result.text;
}

describe("createFallbackModel", () => {
  it("uses the first model when it works", async () => {
    const onSelected = vi.fn();
    const text = await run([entry("a:1", textModel("from A")), entry("b:1", textModel("from B"))], {
      onSelected,
    });
    expect(text).toBe("from A");
    expect(onSelected).toHaveBeenCalledWith(expect.objectContaining({ id: "a:1" }));
  });

  it("moves to the next model when the first is rate limited", async () => {
    const onAttemptError = vi.fn();
    const onSelected = vi.fn();
    const text = await run(
      [entry("a:1", rateLimitedModel()), entry("b:1", textModel("from B"))],
      { onAttemptError, onSelected },
    );
    expect(text).toBe("from B");
    expect(onAttemptError).toHaveBeenCalledTimes(1);
    expect(onSelected).toHaveBeenCalledWith(expect.objectContaining({ id: "b:1" }));
  });

  it("moves on when a stream fails before producing any text", async () => {
    const text = await run([entry("a:1", earlyStreamErrorModel()), entry("b:1", textModel("ok"))]);
    expect(text).toBe("ok");
  });

  it("throws the last error when every model fails", async () => {
    const model = createFallbackModel([entry("a:1", rateLimitedModel())]);
    await expect(
      model.doStream({ prompt: [{ role: "user", content: [{ type: "text", text: "hi" }] }] }),
    ).rejects.toThrow("Resource exhausted");
  });

  it("requires at least one model", () => {
    expect(() => createFallbackModel([])).toThrow();
  });
});
