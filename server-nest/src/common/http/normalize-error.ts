import { HttpException } from "@nestjs/common";
import { config } from "../../config/env";
import { validationMessage } from "../../utils/validationMessage";

export interface NormalizedErrorBody {
  error: {
    code: string;
    message: string;
    installUrl?: string;
    details?: unknown;
  };
}

export interface NormalizedError {
  statusCode: number;
  body: NormalizedErrorBody;
}

const FALLBACK_MESSAGE = "An unexpected error occurred.";
const BODY_TOO_LARGE_MESSAGE = "Request body exceeds the 2 MB limit.";

function firstMessage(value: unknown): string | null {
  if (typeof value === "string" && value) return value;
  if (Array.isArray(value)) {
    const first = value.find((entry) => typeof entry === "string" && entry);
    return (first as string) || null;
  }
  return null;
}

/**
 * Pure port of server/src/middleware/errorHandler.js so both backends emit the
 * exact same `{ error: { code, message, installUrl? } }` contract.
 */
export function normalizeError(
  err: unknown,
  ctx: { method: string; path: string }
): NormalizedError {
  const isNestHttp = err instanceof HttpException;
  const errObj: any = err && typeof err === "object" ? err : {};

  const responsePayload: any = isNestHttp ? err.getResponse() : null;
  const responseObj =
    responsePayload && typeof responsePayload === "object" ? responsePayload : null;

  const isZod = errObj.name === "ZodError" || Array.isArray(errObj.issues);
  const isBodyTooLarge = errObj.type === "entity.too.large";

  const rawStatus = isNestHttp
    ? err.getStatus()
    : errObj.status ?? errObj.statusCode;
  const normalizedStatus =
    Number.isInteger(rawStatus) && rawStatus >= 400 && rawStatus <= 599
      ? rawStatus
      : 500;
  const statusCode = isBodyTooLarge ? 413 : isZod ? 400 : normalizedStatus;

  const legacyCode = statusCode === 500 ? "INTERNAL_SERVER_ERROR" : "REQUEST_FAILED";
  const nestCode = typeof responseObj?.code === "string" ? responseObj.code : null;

  const nestMessage = firstMessage(responsePayload) || firstMessage(responseObj?.message);
  const nestRouteNotFound =
    statusCode === 404 && !nestCode && /^Cannot (GET|POST|PUT|PATCH|DELETE|HEAD|OPTIONS)/.test(
      nestMessage || ""
    );

  let code = isZod
    ? "VALIDATION_ERROR"
    : isBodyTooLarge
      ? "PAYLOAD_TOO_LARGE"
      : nestCode || errObj.code || legacyCode;

  let message: string;
  if (isBodyTooLarge) {
    message = BODY_TOO_LARGE_MESSAGE;
  } else if (isZod) {
    message = validationMessage(errObj);
  } else if (nestRouteNotFound) {
    code = "NOT_FOUND";
    message = `Resource not found: ${ctx.method} ${ctx.path}`;
  } else {
    message =
      nestMessage ||
      firstMessage(errObj.userMessage) ||
      firstMessage(errObj.message) ||
      FALLBACK_MESSAGE;
  }

  const installUrl = errObj.installUrl || responseObj?.installUrl;

  return {
    statusCode,
    body: {
      error: {
        code,
        message,
        ...(installUrl ? { installUrl } : {}),
        ...(config.nodeEnv === "test" && (errObj.details || responseObj?.details)
          ? { details: errObj.details || responseObj?.details }
          : {}),
      },
    },
  };
}
