import { describe, expect, it } from "vitest";
import { parseModelList, resolveChainConfig } from "./registry";

describe("parseModelList", () => {
  it("parses provider:model pairs and keeps slashes in model ids", () => {
    expect(parseModelList("google:gemini-flash-latest, groq:openai/gpt-oss-120b")).toEqual([
      { provider: "google", modelId: "gemini-flash-latest" },
      { provider: "groq", modelId: "openai/gpt-oss-120b" },
    ]);
  });

  it("ignores blanks and unknown providers", () => {
    expect(parseModelList("google:gemini-flash-latest,,openai:gpt-5, nonsense")).toEqual([
      { provider: "google", modelId: "gemini-flash-latest" },
    ]);
  });
});

describe("resolveChainConfig", () => {
  it("skips providers without an API key", () => {
    const chain = resolveChainConfig({
      AI_MODELS: "google:gemini-flash-latest,groq:openai/gpt-oss-120b",
      GROQ_API_KEY: "gsk_test",
    });
    expect(chain.map((c) => c.provider)).toEqual(["groq"]);
  });

  it("uses the default chain when AI_MODELS is not set", () => {
    const chain = resolveChainConfig({ GOOGLE_GENERATIVE_AI_API_KEY: "test" });
    expect(chain.length).toBeGreaterThan(0);
    expect(chain.every((c) => c.provider === "google")).toBe(true);
  });

  it("returns an empty chain when no key is configured", () => {
    expect(resolveChainConfig({})).toEqual([]);
  });
});
