import { describe, expect, it } from "vitest";
import raw from "../../../knowledge/nilora.json";
import { knowledgeBaseSchema } from "./schema";
import { searchSources } from "./search";
import { buildSources } from "./sources";

/**
 * Retrieval eval: questions a real customer might type, in both languages and
 * with the usual spelling noise, paired with the source that answers them.
 * It runs with no API key, so search quality is measured on every commit.
 * `npm run eval` prints the full table.
 */
const golden: Array<[question: string, expected: string]> = [
  // English
  ["Do you offer a free trial?", "faq.trial"],
  ["Can I pay in Sudanese pounds?", "faq.pay-sdg"],
  ["How much is Fiber 300?", "product.fiber"],
  ["How long does fiber installation take?", "faq.install-time"],
  ["Is my area covered by your fiber network?", "faq.coverage"],
  ["My internet is down, what should I do?", "faq.outage"],
  ["Can you move my website from another host?", "faq.migration"],
  ["Do you give static IP addresses?", "faq.static-ip"],
  ["Where is my data stored?", "faq.data-location"],
  ["Can I upgrade or downgrade my plan?", "faq.change-plan"],
  ["Can you build a custom app for us?", "faq.custom-dev"],
  ["Can I import my QuickBooks data into Books?", "faq.books-import"],
  ["Can I get my money back?", "policy.refunds"],
  ["How do I cancel my contract?", "policy.cancellation"],
  ["What compensation do I get if the service is down?", "policy.sla"],
  ["Do you have discounts for startups or NGOs?", "policy.discounts"],
  ["What payment methods do you accept?", "policy.billing"],
  ["What are your support hours?", "company.contact"],
  ["What is your phone number?", "company.contact"],
  ["When was Nilora founded?", "company.profile"],
  ["How much does the helpdesk cost per agent?", "product.desk"],
  ["Do you sell antivirus for our laptops?", "product.shield"],
  ["What does the Business cloud server include?", "product.cloud"],
  // Arabic
  ["هل توجد فترة تجربة مجانية؟", "faq.trial"],
  ["هل يمكنني الدفع بالجنيه السوداني؟", "faq.pay-sdg"],
  ["كم سعر فايبر 300؟", "product.fiber"],
  ["كم يستغرق تركيب الالياف؟", "faq.install-time"],
  ["هل تصل تغطية الألياف إلى منطقتي؟", "faq.coverage"],
  ["الانترنت مقطوع عندي ماذا افعل", "faq.outage"],
  ["أين تحفظ بياناتي؟", "faq.data-location"],
  ["ما هي سياسة استرداد المبلغ؟", "policy.refunds"],
  ["كيف ألغي العقد؟", "policy.cancellation"],
  ["هل لديكم خصم للشركات الناشئة؟", "policy.discounts"],
  ["ما هي ساعات عمل الدعم الفني؟", "company.contact"],
  ["كم سعر نظام المحاسبة لكل مستخدم؟", "product.books"],
  ["هل يمكن ترحيل موقعي من استضافة أخرى؟", "faq.migration"],
];

const kb = knowledgeBaseSchema.parse(raw);
const sources = buildSources(kb);

function rankOf(question: string, expected: string): number {
  const ids = searchSources(question, sources, { limit: 3, minScore: 0 }).map((r) => r.source.id);
  const index = ids.indexOf(expected);
  return index === -1 ? Infinity : index + 1;
}

describe("retrieval eval", () => {
  const results = golden.map(([question, expected]) => ({ question, expected, rank: rankOf(question, expected) }));
  const hitAt1 = results.filter((r) => r.rank === 1).length / results.length;
  const hitAt3 = results.filter((r) => r.rank <= 3).length / results.length;

  it("finds the right source in the top 3 for every question", () => {
    const misses = results.filter((r) => r.rank > 3).map((r) => `${r.question} -> ${r.expected}`);
    expect(misses).toEqual([]);
  });

  it("ranks the right source first for at least 90% of questions", () => {
    if (process.env.MODE === "eval") {
      console.table(results.map((r) => ({ ...r, rank: Number.isFinite(r.rank) ? r.rank : "miss" })));
      console.log(`hit@1 ${(hitAt1 * 100).toFixed(1)}%  hit@3 ${(hitAt3 * 100).toFixed(1)}%  (${results.length} questions)`);
    }
    expect(hitAt1).toBeGreaterThanOrEqual(0.9);
  });
});
