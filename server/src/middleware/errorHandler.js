import { config } from "../config/env.js";
import { validationMessage } from "../utils/validationMessage.js";

export function notFoundHandler(req, res, next) {
  res.status(404).json({
    error: {
      code: "NOT_FOUND",
      message: `Resource not found: ${req.method} ${req.path}`,
    },
  });
}

export function errorHandler(err, req, res, next) {
  if (res.headersSent) {
    return next(err);
  }

  const errorObj = err && typeof err === "object" ? err : {};
  const isZod = errorObj.name === "ZodError" || Array.isArray(errorObj.issues);
  const isBodyTooLarge = errorObj.type === "entity.too.large";
  const rawStatus = errorObj.status ?? errorObj.statusCode;
  const normalizedStatus =
    Number.isInteger(rawStatus) && rawStatus >= 400 && rawStatus <= 599 ? rawStatus : 500;
  const statusCode = isBodyTooLarge ? 413 : isZod ? 400 : normalizedStatus;
  const errorCode = isZod
    ? "VALIDATION_ERROR"
    : isBodyTooLarge
      ? "PAYLOAD_TOO_LARGE"
    : errorObj.code || (statusCode === 500 ? "INTERNAL_SERVER_ERROR" : "REQUEST_FAILED");
  let message;
  if (isBodyTooLarge) {
    message = "Request body exceeds the 2 MB limit.";
  } else if (errorObj.type === "entity.parse.failed") {
    message = "Request body must be valid JSON.";
  } else if (isZod) {
    message = validationMessage(errorObj);
  } else {
    message = errorObj.userMessage || errorObj.message || "An unexpected error occurred.";
  }

  const reason = isZod || errorObj.type === "entity.parse.failed" ? message : errorObj.message || err;
  console.error(`[ERROR] ${req.method} ${req.path}:`, reason);

  res.status(statusCode).json({
    error: {
      code: errorCode,
      message,
      ...(errorObj.installUrl ? { installUrl: errorObj.installUrl } : {}),
      ...(config.nodeEnv === "test" && errorObj.details ? { details: errorObj.details } : {}),
    },
  });
}
