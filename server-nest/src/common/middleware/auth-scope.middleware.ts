import { Injectable, NestMiddleware } from "@nestjs/common";
import type { NextFunction, Request, Response } from "express";

/**
 * The legacy Express app called `router.use(requireAuth)` on the whole
 * /api/v1/albums router and mounted `requireAuth` on /api/v1/forks, so *every*
 * request under those prefixes — including methods with no matching handler —
 * answered 401 before routing. Nest's guards only run when a route matches, so
 * this middleware restores the prefix-level check.
 */
const PROTECTED_PREFIXES = ["/api/v1/albums", "/api/v1/forks"];

const AUTH_PREFIX = "/api/v1/auth";

export function protectedPrefix(req: Request): boolean {
  return PROTECTED_PREFIXES.some(
    (prefix) => req.path === prefix || req.path.startsWith(`${prefix}/`)
  );
}

@Injectable()
export class AuthScopeMiddleware implements NestMiddleware {
  use(req: Request, res: Response, next: NextFunction): void {
    // authRoutes.js applied `preventCaching` to every auth route, before guards.
    if (req.path === AUTH_PREFIX || req.path.startsWith(`${AUTH_PREFIX}/`)) {
      res.setHeader("Cache-Control", "no-store");
    }

    if (!protectedPrefix(req)) return next();

    if (!req.session || !req.user) {
      res.status(401).json({
        error: {
          code: "UNAUTHORIZED",
          message: "You must be signed in to access this resource.",
        },
      });
      return;
    }

    next();
  }
}
