import { Injectable, NestMiddleware } from "@nestjs/common";
import type { NextFunction, Request, Response } from "express";

const SENSITIVE_QUERY_PARAMS = new Set([
  "code",
  "state",
  "token",
  "access_token",
  "refresh_token",
  "secret",
  "client_secret",
]);
const SENSITIVE_HEADERS = new Set([
  "authorization",
  "cookie",
  "set-cookie",
  "x-hub-signature-256",
  "x-github-token",
]);

/** Sanitizes an URL query string so secrets are never printed. */
export function sanitizeUrl(url: string): string {
  try {
    const parsed = new URL(url, "http://localhost");
    for (const key of new Set(parsed.searchParams.keys())) {
      if (SENSITIVE_QUERY_PARAMS.has(key.toLowerCase())) {
        parsed.searchParams.set(key, "[REDACTED]");
      }
    }
    return parsed.pathname + (parsed.search ? parsed.search : "");
  } catch {
    return "[MALFORMED_URL]";
  }
}

/** Masks tokens, authorization headers and cookies. */
export function sanitizeHeaders(headers: Record<string, unknown> | null): Record<string, unknown> {
  if (!headers || typeof headers !== "object") return {};
  const sanitized: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(headers)) {
    sanitized[key] = SENSITIVE_HEADERS.has(key.toLowerCase()) ? "[REDACTED]" : value;
  }
  return sanitized;
}

export function requestLogger(req: Request, res: Response, next: NextFunction): void {
  const start = Date.now();
  const sanitizedPath = sanitizeUrl(req.originalUrl || req.url);

  res.on("finish", () => {
    const duration = Date.now() - start;
    const timestamp = new Date().toISOString();
    console.log(`[${timestamp}] ${req.method} ${sanitizedPath} ${res.statusCode} - ${duration}ms`);
  });

  next();
}

@Injectable()
export class RequestLoggerMiddleware implements NestMiddleware {
  use(req: Request, res: Response, next: NextFunction): void {
    requestLogger(req, res, next);
  }
}
