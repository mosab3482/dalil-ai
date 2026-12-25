import { getChain } from "@/lib/ai/chain";
import { kb, sources } from "@/lib/kb";

export const dynamic = "force-dynamic";

/** Liveness plus a view of the configured failover chain. Never exposes keys. */
export function GET() {
  const chain = getChain();
  return Response.json(
    {
      status: "ok",
      // Which build is answering; set by Vercel, null elsewhere.
      commit: process.env.VERCEL_GIT_COMMIT_SHA?.slice(0, 7) ?? null,
      mode: chain.length > 1 ? "llm" : "offline",
      models: chain.map(({ id, label }) => ({ id, label })),
      knowledgeBase: {
        company: kb.company.name,
        version: kb.meta.version,
        updated: kb.meta.updated,
        sources: sources.length,
      },
    },
    { headers: { "Cache-Control": "no-store" } },
  );
}
