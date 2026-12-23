import { describe, expect, it } from "vitest";
import raw from "../../../knowledge/nilora.json";
import { knowledgeBaseSchema } from "./schema";
import { buildSources, summarizeSources } from "./sources";
import { searchSources } from "./search";

const kb = knowledgeBaseSchema.parse(raw);
const sources = buildSources(kb);

describe("knowledge base file", () => {
  it("matches the schema", () => {
    expect(() => knowledgeBaseSchema.parse(raw)).not.toThrow();
  });

  it("uses reserved example domains so no real company is contacted", () => {
    const text = JSON.stringify(raw);
    const emails = text.match(/[\w.+-]+@[\w.-]+/g) ?? [];
    expect(emails.length).toBeGreaterThan(0);
    for (const email of emails) expect(email).toMatch(/\.example$/);
  });

  it("has unique ids across products, policies and FAQ", () => {
    const ids = sources.map((s) => s.id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it("rejects a plan whose Arabic details do not match the English ones", () => {
    const broken = structuredClone(raw) as { products: { plans: { includes_ar: string[] }[] }[] };
    broken.products[0]!.plans[0]!.includes_ar.pop();
    expect(knowledgeBaseSchema.safeParse(broken).success).toBe(false);
  });

  it("rejects a knowledge base with a missing company name", () => {
    const broken = structuredClone(raw) as { company: { name?: string } };
    delete broken.company.name;
    expect(knowledgeBaseSchema.safeParse(broken).success).toBe(false);
  });
});

describe("buildSources", () => {
  it("creates citable sources for every section", () => {
    const ids = sources.map((s) => s.id);
    expect(ids).toContain("company.profile");
    expect(ids).toContain("company.contact");
    expect(ids).toContain("product.cloud");
    expect(ids).toContain("policy.refunds");
    expect(ids).toContain("faq.trial");
  });

  it("puts plan prices into product text", () => {
    const fiber = sources.find((s) => s.id === "product.fiber");
    expect(fiber?.text).toContain("Fiber 300: USD 95 per month");
    expect(fiber?.textAr).toContain("95");
  });

  it("gives Arabic readers the same product facts as English readers", () => {
    const fiber = sources.find((s) => s.id === "product.fiber");
    // Plan details, features and notes all have an Arabic version.
    expect(fiber?.textAr).toContain("خطة فايبر 300: 95 دولاراً شهرياً");
    expect(fiber?.textAr).toContain("ميغابت");
    expect(fiber?.textAr).toContain("4G");
    expect(fiber?.textAr).toContain("300 دولار");
    expect(fiber?.textAr).not.toMatch(/Mbps|Installation fee|minimum term/);
  });

  it("writes Arabic prices with the right counted-noun form", () => {
    const shield = sources.find((s) => s.id === "product.shield");
    expect(shield?.textAr).toContain("6 دولارات");
    expect(shield?.textAr).toContain("1,200 دولار");
    const books = sources.find((s) => s.id === "product.books");
    expect(books?.textAr).toContain("الخطة المجانية: مجاناً دائماً");
  });

  it("shows the reader an FAQ answer without repeating its question", () => {
    const trial = summarizeSources(sources).find((s) => s.id === "faq.trial");
    expect(trial?.text.startsWith("Q:")).toBe(false);
    expect(trial?.textAr.startsWith("س:")).toBe(false);
    expect(trial?.text).toContain("14");
  });

  it("gives every source an Arabic title", () => {
    for (const s of sources) expect(s.titleAr.length).toBeGreaterThan(0);
  });
});

describe("searchSources", () => {
  it("finds the refund policy from an English question", () => {
    const [top] = searchSources("Can I get my money back?", sources);
    expect(top?.source.id).toBe("policy.refunds");
  });

  it("finds the refund policy from an Arabic question", () => {
    const [top] = searchSources("ما هي سياسة استرداد المبلغ؟", sources);
    expect(top?.source.id).toBe("policy.refunds");
  });

  it("finds fiber from an Arabic internet question", () => {
    const ids = searchSources("كم سعر الانترنت الالياف للشركات؟", sources)
      .slice(0, 2)
      .map((r) => r.source.id);
    expect(ids).toContain("product.fiber");
  });

  it("finds the trial FAQ", () => {
    const ids = searchSources("Do you offer a free trial?", sources)
      .slice(0, 2)
      .map((r) => r.source.id);
    expect(ids).toContain("faq.trial");
  });

  it("prefers the product page for a price question that names a plan", () => {
    const [top] = searchSources("How much is Fiber 300?", sources);
    expect(top?.source.id).toBe("product.fiber");
  });

  it("reports which query terms each result matched", () => {
    const [top] = searchSources("Can I pay in SDG?", sources);
    expect(top?.matched).toContain("sdg");
  });

  it("returns nothing for unrelated questions", () => {
    expect(searchSources("What is the capital of Mongolia?", sources)).toEqual([]);
  });
});
