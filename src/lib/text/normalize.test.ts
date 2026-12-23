import { describe, expect, it } from "vitest";
import { detectLanguage, normalizeArabic, tokenize } from "./normalize";

describe("detectLanguage", () => {
  it("detects Arabic when Arabic letters dominate", () => {
    expect(detectLanguage("كم سعر الاستضافة؟")).toBe("ar");
  });

  it("detects English for Latin text", () => {
    expect(detectLanguage("How much is hosting?")).toBe("en");
  });

  it("treats mixed text with Arabic words as Arabic", () => {
    expect(detectLanguage("كم سعر Nilora Cloud")).toBe("ar");
  });

  it("falls back to English for empty or symbol-only input", () => {
    expect(detectLanguage("")).toBe("en");
    expect(detectLanguage("??? 123")).toBe("en");
  });
});

describe("normalizeArabic", () => {
  it("unifies alef forms, taa marbuta and alef maqsura", () => {
    expect(normalizeArabic("أإآا")).toBe("اااا");
    expect(normalizeArabic("فاتورة")).toBe("فاتوره");
    expect(normalizeArabic("على")).toBe("علي");
  });

  it("strips diacritics and tatweel", () => {
    expect(normalizeArabic("مَرْحَبـــاً")).toBe("مرحبا");
  });
});

describe("tokenize", () => {
  it("lowercases English and drops stop words", () => {
    expect(tokenize("What is the PRICE of Fiber?")).toEqual(
      expect.arrayContaining(["price", "fiber"]),
    );
    expect(tokenize("What is the price")).not.toContain("the");
  });

  it("removes the Arabic definite article and common prefixes", () => {
    const tokens = tokenize("والاستضافة بالدولار");
    expect(tokens).toContain("استضافه");
    expect(tokens).toContain("دولار");
  });

  it("expands bilingual concepts so Arabic and English queries meet", () => {
    expect(tokenize("كم الأسعار")).toContain("#price");
    expect(tokenize("pricing plans")).toContain("#price");
    expect(tokenize("استرجاع المبلغ")).toContain("#refund");
    expect(tokenize("refund")).toContain("#refund");
  });

  it("keeps numbers", () => {
    expect(tokenize("Fiber 300")).toContain("300");
  });
});
