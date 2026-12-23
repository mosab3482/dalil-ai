import { streamText } from "ai";
import { describe, expect, it } from "vitest";
import raw from "../../../knowledge/nilora.json";
import { knowledgeBaseSchema } from "../kb/schema";
import { buildSources } from "../kb/sources";
import { createOfflineModel } from "./offline";

const kb = knowledgeBaseSchema.parse(raw);
const model = createOfflineModel({ kb, sources: buildSources(kb), chunkDelayMs: 0 });

async function ask(question: string) {
  const result = streamText({ model, prompt: question });
  return await result.text;
}

describe("offline model", () => {
  it("answers an English question from the closest source and cites it", async () => {
    const text = await ask("Do you offer a free trial?");
    expect(text).toContain("14");
    expect(text).toContain("[faq.trial]");
  });

  it("answers in Arabic using the Arabic text", async () => {
    const text = await ask("هل يمكنني الدفع بالجنيه السوداني؟");
    expect(text).toMatch(/[\u0600-\u06FF]/);
    expect(text).toContain("[faq.pay-sdg]");
  });

  it("answers both halves of a two-part English question", async () => {
    const text = await ask("How much is Fiber 300, and how long does installation take?");
    expect(text).toContain("[faq.install-time]");
    expect(text).toContain("[product.fiber]");
  });

  it("answers both halves of a two-part Arabic question", async () => {
    const text = await ask("كم سعر فايبر 300 وكم يستغرق التركيب؟");
    expect(text).toContain("[faq.install-time]");
    expect(text).toContain("[product.fiber]");
  });

  it("answers a second question that follows a comma and 'and'", async () => {
    const text = await ask("Where is my data stored, and can I get a refund?");
    expect(text).toContain("[faq.data-location]");
    expect(text).toContain("[policy.refunds]");
  });

  it("keeps a one-part question to a single source", async () => {
    const text = await ask("Can I pay in Sudanese pounds?");
    expect(text.match(/\[[a-z]+\.[a-z0-9-]+\]/g)).toEqual(["[faq.pay-sdg]"]);
  });

  it("points to human support when nothing matches", async () => {
    const text = await ask("What is the capital of Mongolia?");
    expect(text).toContain("support@nilora.example");
    expect(text).not.toMatch(/\[[a-z]+\.[a-z-]+\]/);
  });
});
