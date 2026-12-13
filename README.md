<div align="center">

<img src="./app/assets/thromindLogo.png" alt="ThroMind logo" width="120" />

# ThroMind AI Assistant

**A bilingual (Arabic / English) customer-facing AI assistant that answers from a company knowledge base — with streaming responses.**

![Next.js](https://img.shields.io/badge/Next.js_16-000000?logo=nextdotjs&logoColor=white)
![TypeScript](https://img.shields.io/badge/TypeScript-3178C6?logo=typescript&logoColor=white)
![OpenAI](https://img.shields.io/badge/OpenAI_GPT--4o--mini-412991?logo=openai&logoColor=white)
![Vercel AI SDK](https://img.shields.io/badge/Vercel_AI_SDK-000000?logo=vercel&logoColor=white)
![Docker](https://img.shields.io/badge/Docker-2496ED?logo=docker&logoColor=white)


[![CI](https://github.com/mosab3482/thromind-ai/actions/workflows/ci.yml/badge.svg?branch=main)](https://github.com/mosab3482/thromind-ai/actions/workflows/ci.yml)
</div>

## Overview

An AI chat assistant built for **ThroMind**, a technology company based in Sudan. It answers visitors' questions about products, pricing, policies and company information, replies in the language the user writes in, and **refuses to invent facts** that are not in its knowledge base.

## Features

- **Knowledge-grounded answers** — a JSON knowledge base (`app/data/thromind.json`) is injected into the system prompt, so content updates need no re-training or database
- **Bilingual** — replies in Arabic or English automatically, with RTL-friendly UI
- **Streaming responses** via the Vercel AI SDK for a responsive chat feel
- **Graceful failure handling** — localized messages for quota (429) and invalid-key (401) errors
- **Suggested prompts** and a typing indicator
- **Production Docker image** — multi-stage build using Next.js `standalone` output
- Optional vector-search path (Astra DB + LangChain seeding script) for larger knowledge bases

## Architecture

```mermaid
flowchart LR
    U[Visitor] --> UI[Next.js chat UI]
    UI -->|POST /api/chat| API[Route handler]
    KB[(thromind.json<br/>knowledge base)] --> API
    API -->|system prompt + history| LLM[OpenAI GPT-4o-mini]
    LLM -->|token stream| API --> UI
```

## Tech Stack

Next.js 16 (App Router) · React 19 · TypeScript · OpenAI API · Vercel AI SDK · Custom CSS · Docker · (optional) DataStax Astra DB + LangChain

## Getting Started

```bash
git clone https://github.com/mosab3482/thromind-ai.git
cd thromind-ai
npm install
cp .env.example .env     # add your OPENAI_API_KEY
npm run dev
```

Open <http://localhost:3000>.

### Environment variables

| Variable | Required | Description |
|---|---|---|
| `OPENAI_API_KEY` | ✅ | OpenAI API key |
| `ASTRA_DB_*` | ❌ | Only for the optional vector-DB seeding script |

### Docker

```bash
docker build -t thromind-ai .
docker run -p 3000:3000 --env-file .env thromind-ai
```

## Updating the knowledge base

Edit `app/data/thromind.json` (products, pricing, policies). It is read on every request, so changes apply immediately in development and on the next deploy in production.

## Project Structure

```
.
├── app/
│   ├── api/chat/route.ts     # Streaming chat endpoint + system prompt
│   ├── components/           # Chat bubble, loader, suggested prompts
│   ├── data/thromind.json    # Knowledge base
│   ├── layout.tsx · page.tsx · global.css
├── scripts/loadDb.ts         # Optional: seed Astra DB embeddings
├── Dockerfile                # Multi-stage, standalone output
└── next.config.ts
```

## Tests

```bash
npm run lint
OPENAI_API_KEY=placeholder npm run build
```

CI runs the linter and a production build on every push.

## Roadmap

- [ ] Retrieval (RAG) over the vector store for large knowledge bases
- [ ] Per-IP rate limiting and conversation analytics
- [ ] Automated evaluation set for answer quality

## Author

[Mosab Mohammed Alawad](https://github.com/mosab3482) · [LinkedIn](https://www.linkedin.com/in/mosab3482/)
