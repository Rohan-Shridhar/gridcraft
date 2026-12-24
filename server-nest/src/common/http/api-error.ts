import { HttpException } from "@nestjs/common";

/**
 * Builds an HttpException whose payload is unwrapped by AllExceptionsFilter into
 * `{ error: { code, message, ...extra } }` — the legacy Express error envelope.
 */
export function apiError(
  status: number,
  code: string,
  message: string,
  extra: Record<string, unknown> = {}
): HttpException {
  return new HttpException({ code, message, ...extra }, status);
}

export const unauthorizedTokenError = () =>
  apiError(401, "UNAUTHORIZED", "Missing or invalid session token.");
