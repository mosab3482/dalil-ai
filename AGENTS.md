# Working on Dalil

Bilingual (Arabic/English) support assistant. Next.js 16 App Router, React 19, Vercel AI SDK 7, TypeScript strict. See README.md for the architecture.

## Commands

- `npm test`: unit tests (Vitest). Write the test first for new logic in `src/lib`.
- `npm run eval`: retrieval eval. Keep hit@1 at 90% or above when you touch search, normalisation or the knowledge base.
- `npm run lint` and `npm run typecheck` must pass.
- `npm run build && npm run test:e2e`: Playwright, offline mode, desktop and phone.

## Rules

- Company facts live only in `knowledge/*.json`. Every English field or list has an `_ar` twin; the schema enforces equal lengths.
- Never hard-code user-facing strings in components. Add them to both dictionaries in `src/lib/i18n.ts`.
- Use logical CSS properties (`inline-start`, `inline-end`) so the Arabic layout mirrors. Colours come from the tokens in `src/app/globals.css`.
- The model may only cite ids that exist; `src/lib/ai/citations.ts` drops the rest. Keep it that way.
- No secrets in the repository. The app must keep working with no API keys (offline mode).

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->
