import type { UIMessage } from "ai";

export interface MessageMetadata {
  createdAt?: number;
  /** Label of the model that answered, for example "Gemini · gemini-flash-latest". */
  model?: string;
  provider?: string;
  offline?: boolean;
  latencyMs?: number;
  /** Ids of models that failed before one answered. */
  fallbackFrom?: string[];
}

export type DalilMessage = UIMessage<MessageMetadata>;

export type ApiErrorCode =
  | "invalid_request"
  | "invalid_json"
  | "message_too_long"
  | "payload_too_large"
  | "forbidden_origin"
  | "rate_limited"
  | "server_error";
