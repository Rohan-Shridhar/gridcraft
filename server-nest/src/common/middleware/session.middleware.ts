import { Injectable, NestMiddleware } from "@nestjs/common";
import type { NextFunction, Request, Response } from "express";
import { config } from "../../config/env";
import { decryptToken, verifySessionPayload } from "../../utils/crypto";

/**
 * Port of server/src/middleware/auth.js loadSession: verifies the signed session
 * cookie and attaches `req.session` / `req.user`, clearing corrupted cookies.
 */
export function loadSession(req: Request, res: Response, next: NextFunction): void {
  const sessionCookie = req.cookies?.[config.session.cookieName];

  if (!sessionCookie) {
    req.session = null;
    req.user = null;
    return next();
  }

  const clearCookieOptions = {
    httpOnly: true,
    secure: config.isProduction,
    sameSite: "lax" as const,
    path: "/",
  };

  const payload: any = verifySessionPayload(sessionCookie, config.session.secret);
  if (
    !payload ||
    !payload.user ||
    typeof payload.user !== "object" ||
    Array.isArray(payload.user) ||
    typeof payload.createdAt !== "number" ||
    !Number.isFinite(payload.createdAt)
  ) {
    req.session = null;
    req.user = null;
    res.clearCookie(config.session.cookieName, clearCookieOptions);
    return next();
  }

  if (Date.now() - payload.createdAt > config.session.maxAgeMs) {
    req.session = null;
    req.user = null;
    res.clearCookie(config.session.cookieName, clearCookieOptions);
    return next();
  }

  req.session = payload;
  req.user = payload.user;
  next();
}

@Injectable()
export class SessionMiddleware implements NestMiddleware {
  use(req: Request, res: Response, next: NextFunction): void {
    loadSession(req, res, next);
  }
}

export function getSessionAccessToken(req: Request): string | null {
  if (!req?.session?.encryptedToken) return null;
  try {
    return decryptToken(req.session.encryptedToken, config.session.encryptionKey) || null;
  } catch (err: any) {
    console.error("Failed to decrypt session token:", err?.message);
    return null;
  }
}
