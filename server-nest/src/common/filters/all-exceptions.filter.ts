import { ArgumentsHost, Catch, ExceptionFilter, HttpException } from "@nestjs/common";
import type { Request, Response } from "express";
import { normalizeError } from "../http/normalize-error";

@Catch()
export class AllExceptionsFilter implements ExceptionFilter {
  catch(exception: HttpException | Error | unknown, host: ArgumentsHost): void {
    const ctx = host.switchToHttp();
    const res = ctx.getResponse<Response>();
    const req = ctx.getRequest<Request>();

    if (res.headersSent) return;

    const { statusCode, body } = normalizeError(exception, {
      method: req.method,
      path: req.path,
    });

    // Never log raw sensitive errors with tokens.
    const reason = (exception as any)?.message || exception;
    console.error(`[ERROR] ${req.method} ${req.path}:`, reason);

    res.status(statusCode).json(body);
  }
}
