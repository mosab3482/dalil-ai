import { createUIMessageStreamResponse, streamText, toUIMessageStream } from "ai";
import { getChain } from "@/lib/ai/chain";
import { createFallbackModel, type ChainEntry } from "@/lib/ai/fallback";
import { buildInstructions, selectSources } from "@/lib/ai/prompt";
import type { ApiErrorCode, MessageMetadata } from "@/lib/chat-types";
import { kb, sources } from "@/lib/kb";
import { createRateLimiter } from "@/lib/security/rate-limit";
import { LIMITS, getClientIp, isAllowedOrigin, parseChatRequest } from "@/lib/security/request";
import { detectLanguage } from "@/lib/text/normalize";

// Up to four hosted models at 10 s each to start answering, then the offline
// model, which always answers: the request must outlast the whole chain.
export const maxDuration = 60;

const limiter = createRateLimiter({
  limit: Number(process.env.RATE_LIMIT_PER_MINUTE) || 10,
  windowMs: 60_000,
});

const allowedOrigins = (process.env.ALLOWED_ORIGINS ?? "")
  .split(",")
  .map((o) => o.trim())
  .filter(Boolean);

function errorResponse(status: number, error: ApiErrorCode, headers: HeadersInit = {}) {
  return Response.json({ error }, { status, headers });
}

export async function POST(req: Request) {
  if (!isAllowedOrigin(req.headers.get("origin"), req.headers.get("host"), allowedOrigins)) {
    return errorResponse(403, "forbidden_origin");
  }

  if (Number(req.headers.get("content-length") ?? 0) > LIMITS.maxBodyBytes) {
    return errorResponse(413, "payload_too_large");
  }

  const rate = limiter.check(getClientIp(req.headers));
  if (!rate.ok) {
    return errorResponse(429, "rate_limited", { "Retry-After": String(rate.retryAfterSeconds) });
  }

  let body: unknown;
  try {
    const raw = await req.text();
    if (raw.length > LIMITS.maxBodyBytes) return errorResponse(413, "payload_too_large");
    body = JSON.parse(raw);
  } catch {
    return errorResponse(400, "invalid_json");
  }

  const request = parseChatRequest(body);
  if (!request.ok) return errorResponse(request.status, request.code);

  const startedAt = Date.now();
  const failedModels: string[] = [];
  let answeredBy: ChainEntry | undefined;

  const model = createFallbackModel(getChain(), {
    onSelected: (entry) => {
      answeredBy = entry;
    },
    onAttemptError: (entry, error) => {
      failedModels.push(entry.id);
      console.warn(
        JSON.stringify({
          event: "model_failed",
          model: entry.id,
          error: error instanceof Error ? error.message.slice(0, 200) : String(error),
        }),
      );
    },
  });

  const result = streamText({
    model,
    instructions: buildInstructions(kb, selectSources(request.lastUserText, sources), {
      language: detectLanguage(request.lastUserText),
    }),
    messages: request.messages,
    maxOutputTokens: 900,
    temperature: 0.2,
    reasoning: "low",
    maxRetries: 0, // the failover chain is the retry strategy
    abortSignal: req.signal,
    onEnd: ({ totalUsage }) => {
      console.info(
        JSON.stringify({
          event: "chat_completed",
          model: answeredBy?.id,
          fallbackFrom: failedModels,
          latencyMs: Date.now() - startedAt,
          inputTokens: totalUsage.inputTokens,
          outputTokens: totalUsage.outputTokens,
        }),
      );
    },
  });

  return createUIMessageStreamResponse({
    headers: { "X-RateLimit-Remaining": String(rate.remaining) },
    stream: toUIMessageStream({
      stream: result.stream,
      sendReasoning: false,
      messageMetadata: ({ part }): MessageMetadata | undefined => {
        if (part.type === "start") return { createdAt: Date.now() };
        if (part.type === "finish") {
          return {
            model: answeredBy?.label,
            provider: answeredBy?.provider,
            offline: answeredBy?.provider === "offline",
            latencyMs: Date.now() - startedAt,
            fallbackFrom: failedModels,
          };
        }
        return undefined;
      },
      onError: (error) => {
        console.error(JSON.stringify({ event: "chat_failed", error: String(error).slice(0, 300) }));
        return "server_error";
      },
    }),
  });
}
