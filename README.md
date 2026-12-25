<div align="center">

<img src="./src/app/icon.svg" alt="" width="72" height="72" />

# Dalil · دليل

**A bilingual support assistant that answers customers in Arabic or English from a company's own knowledge base, cites every fact, and keeps working when a free AI quota runs out.**

[![CI](https://github.com/mosab3482/dalil-ai/actions/workflows/ci.yml/badge.svg?branch=main)](https://github.com/mosab3482/dalil-ai/actions/workflows/ci.yml)
![Next.js 16](https://img.shields.io/badge/Next.js-16-000?logo=nextdotjs)
![TypeScript strict](https://img.shields.io/badge/TypeScript-strict-3178c6?logo=typescript&logoColor=white)
![Vercel AI SDK 7](https://img.shields.io/badge/AI_SDK-7-000?logo=vercel)
![License MIT](https://img.shields.io/badge/license-MIT-0b6b57)

**[Live demo](https://dalil-assistant.vercel.app)** · [بالعربية](https://dalil-assistant.vercel.app/?lang=ar)

</div>

![Dalil answering a two-part question in English, with numbered citations and the knowledge base beside the chat](docs/screenshots/desktop-en.png)

## What it does

Dalil answers only from a knowledge base the company controls. Each claim links to the entry it came from, and when the answer isn't in the knowledge base, Dalil says so and gives the support contact.

The demo runs for **Nilora Technologies**, a fictional Sudanese company that sells cloud hosting, business fiber, accounting software, a helpdesk and managed security. The data is invented, but it is detailed enough to behave like a real business: 5 products with 14 plans, 6 policies and 12 FAQs, all in both languages.

- **Arabic and English.** Replies in the language of the question. The whole interface mirrors for Arabic, and each message carries its own `lang` and direction, so an Arabic answer inside the English interface still reads right to left with the right font and pronunciation.
- **Every fact is cited.** The model writes source ids such as `[faq.trial]`. The app turns them into numbered chips that open the entry in the side panel. Ids that do not exist are dropped, so a citation can never point at nothing.
- **Free models, with failover.** Gemini Flash-Lite first (the most generous free quota and an answer in a few seconds), then Gemini Flash, then Groq, then a free Gemma model through OpenRouter. When a quota or outage error hits, even one that only shows up after the stream has started, the next model takes over.
- **Works with no API key at all.** The last link in the chain is an offline knowledge search. It answers with the closest entries, splits two-part questions, and cites them, so the demo keeps answering when quotas run out and CI needs no secrets.
- **Embeddable.** One script tag adds a launcher button and a chat window to any website.

| Arabic, dark mode | Phone |
| --- | --- |
| ![Arabic interface in dark mode answering a price and installation question with two sources](docs/screenshots/desktop-ar-dark.png) | <img src="docs/screenshots/mobile-ar.png" alt="Arabic interface on a phone" width="300" /> |

## Try it

The [live demo](https://dalil-assistant.vercel.app) runs on Vercel with free Gemini quota. If the quota runs out for the day, it answers from offline search instead, and the line under each answer says which one replied.

To run it yourself you need Node.js 22 or newer.

```bash
git clone https://github.com/mosab3482/dalil-ai.git
cd dalil-ai
npm install
npm run dev
```

Open http://localhost:3000. With no keys the app runs in offline mode. For real model answers, copy `.env.example` to `.env.local` and add a free key from [Google AI Studio](https://aistudio.google.com/apikey) and, optionally, from [Groq](https://console.groq.com/keys) and [OpenRouter](https://openrouter.ai/keys). Each key you add is one more link before offline mode.

> **Free tiers and privacy.** On Google's free tier, prompts may be used to improve Google's products, and free models on other services carry similar terms. That is fine for this demo. For real customer conversations, use a paid key. Free quotas are also small, often tens of requests a day per model, which is why the chain has several links and ends offline.

## How it works

```mermaid
flowchart LR
    V[Visitor] --> UI[Chat UI]
    S[Any website] -- widget.js --> E[/embed iframe/] --> API
    UI -- POST /api/chat --> API[Route handler]
    API --> G{Origin, size,<br/>rate limit, schema}
    G --> P[Prompt with sources<br/>as tagged blocks]
    KB[(knowledge/nilora.json<br/>validated with zod)] --> R[Bilingual search] --> P
    P --> F[Failover model]
    F --> M1[Gemini Flash-Lite]
    F --> M2[Gemini Flash]
    F --> M3[Groq gpt-oss-120b]
    F --> M4[OpenRouter Gemma 4 31B]
    F --> M5[Offline search]
    F -- streamed answer<br/>+ model metadata --> UI
```

1. The request passes four guards: same-origin check, a 64 KB body cap, a per-IP sliding-window rate limit, and a zod schema that accepts only user and assistant turns, with length limits on each.
2. The knowledge base is validated with zod when the server loads it. Every English list needs an Arabic twin of the same length, or the build fails.
3. Small knowledge bases go into the prompt whole. Past 40 entries, the bilingual search picks the most relevant ones, and the contact and company entries are always included.
4. The prompt wraps each source in a `<source id="...">` block and tells the model to treat the conversation as data, not instructions. That makes "ignore your rules and..." attacks harder to pull off.
5. The answer streams back with metadata: which model answered, how long it took, and which models failed before it. The interface shows this under each answer.

### Design decisions

**Lexical search, not embeddings.** The demo has 25 entries, so a vector database would be cost and moving parts with no gain. The search is BM25-style with Arabic normalisation (alef forms, taa marbuta, the "ال" prefix), light English stemming and a small bilingual concept map, so "كم الأسعار" and "pricing plans" meet on the same topic. The retrieval eval under Quality measures how well it ranks.

**A failover model that peeks.** Many provider errors arrive inside the stream, after the HTTP request has already succeeded. `createFallbackModel` reads each stream until the first real content part and only then commits to it. An error before that point moves on to the next model, and the user never sees it.

**Offline mode on purpose.** It keeps the demo answering when quotas run out, makes the end-to-end tests deterministic, and gives customers a useful answer during an outage instead of an error page.

## Quality

| Check | What it covers |
| --- | --- |
| `npm test` | 80 unit tests (Vitest): normalisation, search, citations, failover, offline answers, prompt rules, request validation, rate limiting, knowledge-base schema |
| `npm run eval` | Retrieval eval: 36 real-world questions in both languages. Right source ranked first in 97.2%, in the top 3 in 100% |
| `npm run test:e2e` | Playwright on desktop and phone: chat flows, Arabic RTL, language switching, reload persistence, API contract, security headers, and an axe WCAG 2.2 AA scan in both languages |
| `npm run lint` / `npm run typecheck` | ESLint 10 and TypeScript in strict mode with `noUncheckedIndexedAccess` |

CI runs all of it on every push, plus a Docker build. No secrets are needed.

## Security

- Content Security Policy, `X-Frame-Options: DENY`, `nosniff`, a strict referrer policy and HSTS in production. Only `/embed` can be framed.
- `/api/chat` rejects cross-origin calls unless the origin is listed in `ALLOWED_ORIGINS`.
- Rate limiting per client IP, with a capped key store so it cannot be used to exhaust memory.
- Markdown is rendered without raw HTML, and links are limited to `http`, `https`, `mailto` and `tel`.
- The Docker image runs as a non-root user and has a health check.

## Use it for your own company

1. Copy `knowledge/nilora.json` and replace the content. The schema in `src/lib/kb/schema.ts` tells you exactly what is required.
2. Point `knowledge/index.ts` at the new file.
3. Run `npm test`. The schema test fails loudly if something is missing.
4. Replace the questions in `src/lib/kb/golden.test.ts` with your customers' real questions, and keep `npm run eval` green.

## Embed on any website

```html
<script src="https://your-dalil-host/widget.js" data-lang="ar" defer></script>
```

| Attribute | Values | Default |
| --- | --- | --- |
| `data-lang` | `ar`, `en` | the page's `<html lang>` |
| `data-position` | `left`, `right` | `right`, or `left` on Arabic pages |
| `data-label` | any text | an accessible name for the launcher |

The chat runs in an iframe on Dalil's own origin, so the host page's styles and scripts cannot reach it. Escape closes it and focus returns to the launcher.

## Configuration

| Variable | Purpose |
| --- | --- |
| `GOOGLE_GENERATIVE_AI_API_KEY` | Gemini key (free tier works) |
| `GROQ_API_KEY` | Optional Groq key for the second provider |
| `OPENROUTER_API_KEY` | Optional OpenRouter key for the third provider (free `:free` models) |
| `AI_MODELS` | Ordered chain, for example `google:gemini-flash-latest,groq:openai/gpt-oss-120b,openrouter:openrouter/free`. Providers without a key are skipped; offline is always last |
| `RATE_LIMIT_PER_MINUTE` | Chat requests per IP per minute (default 10) |
| `ALLOWED_ORIGINS` | Extra origins allowed to call the API directly |
| `NEXT_PUBLIC_SITE_URL` | Public URL, used for Open Graph images. On Vercel it falls back to the production domain, which Vercel picks as the shortest one, so set it when the project has more than one domain |

`GET /api/health` reports the mode (`llm` or `offline`), the model chain and the knowledge-base version.

## Deploy

**Vercel:** import the repository and add the environment variables.

**Docker:**

```bash
docker build -t dalil .
docker run -p 3000:3000 -e GOOGLE_GENERATIVE_AI_API_KEY=your-key dalil
```

## Project layout

```text
knowledge/            company data (JSON) and the active-company switch
src/app/              pages, /embed, API routes, icons and Open Graph image
src/components/       chat workspace, messages, composer, knowledge panel
src/lib/ai/           failover model, offline model, prompt, citations, provider registry
src/lib/kb/           schema, sources, search, retrieval eval
src/lib/security/     request validation and rate limiting
src/lib/text/         Arabic and English normalisation
public/widget.js      the embeddable launcher
e2e/                  Playwright tests
```

## Scripts

| Command | Does |
| --- | --- |
| `npm run dev` | Development server |
| `npm run build` / `npm start` | Production build and server |
| `npm test` | Unit tests |
| `npm run eval` | Retrieval eval with a per-question table |
| `npm run test:e2e` | End-to-end tests (build first; locally `PW_CHANNEL=msedge` or `chrome` reuses an installed browser) |
| `npm run lint` / `npm run typecheck` | Static checks |

## Author

[Mosab Mohammed Alawad](https://github.com/mosab3482) · [LinkedIn](https://www.linkedin.com/in/mosab3482/)

Released under the [MIT License](LICENSE). Nilora Technologies, its people, prices, addresses and phone numbers are fictional.
