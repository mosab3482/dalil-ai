export const site = {
  name: "Dalil",
  nameAr: "دليل",
  description:
    "Open-source bilingual support assistant. Answers customers in Arabic or English from a company's own knowledge base, cites every fact, and keeps working when a free LLM quota runs out.",
  repoUrl: "https://github.com/mosab3482/dalil-ai",
  url: process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000",
  /** Product names stay in Latin script in both languages. */
  stack: ["Next.js 16", "React 19", "TypeScript", "Vercel AI SDK 7", "Zod", "Vitest", "Playwright"],
} as const;
