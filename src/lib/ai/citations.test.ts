import { describe, expect, it } from "vitest";
import { linkCitations } from "./citations";

const known = new Set(["product.cloud", "faq.trial", "policy.refunds"]);
const isKnown = (id: string) => known.has(id);

describe("linkCitations", () => {
  it("turns a citation into a numbered link and records the id", () => {
    const { markdown, ids } = linkCitations("Starter costs USD 12 [product.cloud].", isKnown);
    expect(ids).toEqual(["product.cloud"]);
    expect(markdown).toBe("Starter costs USD 12 [1](#cite-product.cloud).");
  });

  it("reuses the same number for repeated citations", () => {
    const { markdown, ids } = linkCitations(
      "A [product.cloud] and B [faq.trial] and C [product.cloud]",
      isKnown,
    );
    expect(ids).toEqual(["product.cloud", "faq.trial"]);
    expect(markdown).toContain("[1](#cite-product.cloud)");
    expect(markdown).toContain("[2](#cite-faq.trial)");
    expect(markdown.match(/\[1\]/g)).toHaveLength(2);
  });

  it("supports comma separated groups", () => {
    const { ids, markdown } = linkCitations("See [faq.trial, policy.refunds].", isKnown);
    expect(ids).toEqual(["faq.trial", "policy.refunds"]);
    expect(markdown).toBe("See [1](#cite-faq.trial)[2](#cite-policy.refunds).");
  });

  it("drops citations to ids that do not exist", () => {
    const { ids, markdown } = linkCitations("Made up [product.laptops] fact.", isKnown);
    expect(ids).toEqual([]);
    expect(markdown).toBe("Made up fact.");
  });

  it("leaves ordinary brackets and markdown links alone", () => {
    const text = "Use [the portal](https://my.nilora.example) or [optional] steps.";
    expect(linkCitations(text, isKnown).markdown).toBe(text);
  });

  it("hides a half-streamed citation at the end", () => {
    const { markdown } = linkCitations("Starter costs USD 12 [product.clo", isKnown, {
      streaming: true,
    });
    expect(markdown).toBe("Starter costs USD 12 ");
  });
});
