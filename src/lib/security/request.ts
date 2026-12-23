import { z } from "zod";

export const LIMITS = {
  maxIncomingMessages: 60,
  maxHistory: 12,
  maxUserChars: 2_000,
  maxAssistantChars: 8_000,
  maxBodyBytes: 64_000,
} as const;

const partSchema = z.looseObject({ type: z.string().max(64) });

const messageSchema = z.object({
  id: z.string().max(200).optional(),
  role: z.enum(["user", "assistant"]),
  parts: z.array(partSchema).max(100),
});

const bodySchema = z.object({
  messages: z.array(messageSchema).min(1).max(LIMITS.maxIncomingMessages),
});

export interface ChatMessage {
  role: "user" | "assistant";
  content: string;
}

export type ParsedChatRequest =
  | { ok: true; messages: ChatMessage[]; lastUserText: string }
  | { ok: false; code: "invalid_request" | "message_too_long"; status: number };

const textOf = (parts: z.infer<typeof partSchema>[]) =>
  parts
    .filter((p): p is { type: "text"; text: string } => p.type === "text" && typeof p.text === "string")
    .map((p) => p.text)
    .join("\n")
    .trim();

/**
 * Validates the body sent by `useChat` and reduces it to plain text turns.
 * Clients can only send `user` and `assistant` turns, never `system`, so the
 * instructions cannot be overridden from the browser.
 */
export function parseChatRequest(body: unknown): ParsedChatRequest {
  const parsed = bodySchema.safeParse(body);
  if (!parsed.success) return { ok: false, code: "invalid_request", status: 400 };

  const turns: ChatMessage[] = parsed.data.messages
    .map((m) => ({ role: m.role, content: textOf(m.parts) }))
    .filter((m) => m.content.length > 0);

  const last = turns.at(-1);
  if (!last || last.role !== "user") return { ok: false, code: "invalid_request", status: 400 };
  if (last.content.length > LIMITS.maxUserChars) {
    return { ok: false, code: "message_too_long", status: 413 };
  }

  let history = turns.slice(-LIMITS.maxHistory).map((m) => ({
    role: m.role,
    content: m.content.slice(0, m.role === "user" ? LIMITS.maxUserChars : LIMITS.maxAssistantChars),
  }));
  while (history[0]?.role === "assistant") history = history.slice(1);

  return { ok: true, messages: history, lastUserText: last.content };
}

/** Same-origin requests and requests without an Origin header are allowed. */
export function isAllowedOrigin(origin: string | null, host: string | null, allowed: string[]): boolean {
  if (!origin) return true;
  try {
    const url = new URL(origin);
    return url.host === host || allowed.includes(url.origin);
  } catch {
    return false;
  }
}

/**
 * Best-effort client address for rate limiting. Behind Vercel or another
 * trusted proxy the first x-forwarded-for entry is the real client.
 */
export function getClientIp(headers: Headers): string {
  const forwarded = headers.get("x-forwarded-for")?.split(",")[0]?.trim();
  return forwarded || headers.get("x-real-ip")?.trim() || "unknown";
}
