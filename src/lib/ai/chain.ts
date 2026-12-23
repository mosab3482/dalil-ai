import { kb, sources } from "../kb";
import type { ChainEntry } from "./fallback";
import { createChain } from "./registry";

let chain: ChainEntry[] | undefined;

/**
 * The failover chain, built once per server process from the environment.
 * In development it is rebuilt on every call: building it is cheap, and a
 * cached chain would keep serving old code after a hot reload.
 */
export function getChain(): ChainEntry[] {
  if (process.env.NODE_ENV !== "production") return createChain(process.env, kb, sources);
  chain ??= createChain(process.env, kb, sources);
  return chain;
}
