type SiteEnv = Partial<
  Record<"NEXT_PUBLIC_SITE_URL" | "VERCEL_PROJECT_PRODUCTION_URL" | "VERCEL_URL", string>
>;

/**
 * Public URL used for absolute links such as Open Graph images.
 * An explicit NEXT_PUBLIC_SITE_URL wins; on Vercel the system variables
 * give the production domain without any manual setup.
 */
export function resolveSiteUrl(env: SiteEnv): string {
  if (env.NEXT_PUBLIC_SITE_URL) return env.NEXT_PUBLIC_SITE_URL;
  if (env.VERCEL_PROJECT_PRODUCTION_URL) return `https://${env.VERCEL_PROJECT_PRODUCTION_URL}`;
  if (env.VERCEL_URL) return `https://${env.VERCEL_URL}`;
  return "http://localhost:3000";
}

export const site = {
  name: "Dalil",
  nameAr: "دليل",
  description:
    "Open-source bilingual support assistant. Answers customers in Arabic or English from a company's own knowledge base, cites every fact, and keeps working when a free LLM quota runs out.",
  repoUrl: "https://github.com/mosab3482/dalil-ai",
  url: resolveSiteUrl({
    NEXT_PUBLIC_SITE_URL: process.env.NEXT_PUBLIC_SITE_URL,
    VERCEL_PROJECT_PRODUCTION_URL: process.env.VERCEL_PROJECT_PRODUCTION_URL,
    VERCEL_URL: process.env.VERCEL_URL,
  }),
  /** Product names stay in Latin script in both languages. */
  stack: ["Next.js 16", "React 19", "TypeScript", "Vercel AI SDK 7", "Zod", "Vitest", "Playwright"],
} as const;
