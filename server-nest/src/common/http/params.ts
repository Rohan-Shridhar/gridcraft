import type { Request } from "express";

/** Express 5 types route params as `string | string[]`; route params here are always scalars. */
export function params(req: Request): Record<string, string> {
  return (req.params || {}) as unknown as Record<string, string>;
}

/** Query values may be string | string[] | ParsedQs; the legacy controllers pass them through. */
export function query(req: Request): Record<string, any> {
  return req.query as unknown as Record<string, any>;
}
