import { describe, expect, it } from "vitest";
import raw from "../../../knowledge/nilora.json";
import { knowledgeBaseSchema } from "../kb/schema";
import { buildSources } from "../kb/sources";
import { createChain, OFFLINE_ENTRY_ID, parseModelList, resolveChainConfig } from "./registry";

const kb = knowledgeBaseSchema.parse(raw);
const sources = buildSources(kb);

describe("parseModelList", () => {
  it("parses provider:model pairs and keeps slashes in model ids", () => {
    expect(parseModelList("google:gemini-flash-latest, groq:openai/gpt-oss-120b")).toEqual([
      { provider: "google", modelId: "gemini-flash-latest" },
      { provider: "groq", modelId: "openai/gpt-oss-120b" },
    ]);
  });

  it("keeps the colon in OpenRouter ids such as :free", () => {
    expect(parseModelList("openrouter:google/gemma-4-31b-it:free")).toEqual([
      { provider: "openrouter", modelId: "google/gemma-4-31b-it:free" },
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

  it("tries Gemini Flash-Lite before Flash by default", () => {
    const chain = resolveChainConfig({ GOOGLE_GENERATIVE_AI_API_KEY: "test" });
    expect(chain.map((c) => c.modelId)).toEqual(["gemini-flash-lite-latest", "gemini-flash-latest"]);
  });

  it("puts OpenRouter last in the default chain, after Gemini and Groq", () => {
    const chain = resolveChainConfig({
      GOOGLE_GENERATIVE_AI_API_KEY: "test",
      GROQ_API_KEY: "gsk_test",
      OPENROUTER_API_KEY: "sk-or-test",
    });
    expect(chain.map((c) => c.provider)).toEqual(["google", "google", "groq", "openrouter"]);
    expect(chain.at(-1)?.modelId).toMatch(/:free$/);
  });

  it("runs on OpenRouter alone when it is the only key", () => {
    const chain = resolveChainConfig({ OPENROUTER_API_KEY: "sk-or-test" });
    expect(chain.map((c) => c.provider)).toEqual(["openrouter"]);
  });

  it("returns an empty chain when no key is configured", () => {
    expect(resolveChainConfig({})).toEqual([]);
  });
});

describe("createChain", () => {
  it("builds an OpenRouter model and keeps offline search as the last link", () => {
    const chain = createChain(
      { AI_MODELS: "openrouter:google/gemma-4-31b-it:free", OPENROUTER_API_KEY: "sk-or-test" },
      kb,
      sources,
    );
    expect(chain.map((entry) => entry.id)).toEqual([
      "openrouter:google/gemma-4-31b-it:free",
      OFFLINE_ENTRY_ID,
    ]);
    const [openrouter] = chain;
    expect(openrouter?.label).toBe("OpenRouter · google/gemma-4-31b-it:free");
    expect(openrouter?.model).toMatchObject({
      specificationVersion: "v4",
      modelId: "google/gemma-4-31b-it:free",
    });
  });
});
