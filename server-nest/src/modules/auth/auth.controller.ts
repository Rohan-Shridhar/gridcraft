import crypto from "node:crypto";
import { Controller, Get, HttpCode, Post, Req, Res, UseGuards } from "@nestjs/common";
import type { Request, Response } from "express";
import { config } from "../../config/env";
import { encryptToken, generateRandomState, signSessionPayload } from "../../utils/crypto";
import { githubAuthService as githubAuthServiceImpl } from "../../services/githubAuthService";
const githubAuthService: any = githubAuthServiceImpl;
import { albumService as albumServiceImpl } from "../../services/albumService";
const albumService: any = albumServiceImpl;
import { getSessionAccessToken } from "../../common/middleware/session.middleware";
import { RequireAuthGuard } from "../../common/guards/require-auth.guard";

function authCookieOptions() {
  return {
    httpOnly: true,
    secure: config.isProduction,
    sameSite: "lax" as const,
    path: "/",
  };
}

function frontendBaseUrl(): string {
  return String(config.frontendUrl || "").replace(/\/+$/, "");
}

function frontendHost(): string {
  const frontendUrl = frontendBaseUrl();
  try {
    return new URL(frontendUrl).host;
  } catch {
    return frontendUrl.replace(/^[a-z][a-z0-9+.-]*:\/\//i, "").replace(/\/.*$/, "");
  }
}

function statesMatch(received: unknown, expected: unknown): boolean {
  if (typeof received !== "string" || typeof expected !== "string" || !received || !expected) {
    return false;
  }
  const a = Buffer.from(received, "utf8");
  const b = Buffer.from(expected, "utf8");
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}

/**
 * Port of server/src/controllers/authController.js â€” identical cookie names,
 * OAuth state handling, redirect targets and JSON payloads.
 */
@Controller("api/v1/auth")
export class AuthController {
  @Get("github")
  startGitHubAuth(@Req() req: Request, @Res() res: Response) {
    const state = generateRandomState(32);

    res.cookie(config.session.stateCookieName, state, {
      ...authCookieOptions(),
      maxAge: config.session.stateMaxAgeMs,
    });

    const authUrl = githubAuthService.getAuthorizationUrl(state);

    if (req.query.format === "json" || req.headers.accept?.includes("application/json")) {
      return res.json({ url: authUrl, state });
    }

    return res.redirect(authUrl);
  }

  @Get("github/callback")
  async handleGitHubCallback(@Req() req: Request, @Res() res: Response) {
    const code = req.query.code as string | undefined;
    const state = req.query.state as string | undefined;
    const error = req.query.error as string | undefined;
    const error_description = req.query.error_description as string | undefined;
    const storedState = (req.cookies as Record<string, string> | undefined)?.[
      config.session.stateCookieName
    ];
    const frontendUrl = frontendBaseUrl();

    res.clearCookie(config.session.stateCookieName, authCookieOptions());

    const wantsJson = req.headers.accept?.includes("application/json");

    if (error) {
      const msg =
        typeof error_description === "string" && error_description
          ? error_description
          : typeof error === "string"
            ? error
            : "OAuth authorization failed.";
      if (wantsJson) {
        return res.status(400).json({ error: { code: "OAUTH_DENIED", message: msg } });
      }
      return res.redirect(`${frontendUrl}/?auth_error=${encodeURIComponent(msg)}`);
    }

    if (!statesMatch(state, storedState)) {
      const cookiePresent = storedState !== undefined;
      console.warn(
        "[OAUTH_STATE_FAILURE]",
        JSON.stringify({
          cookiePresent,
          hostname: req.hostname,
          protocol: req.protocol,
          xForwardedProto: req.get("x-forwarded-proto") || null,
          statePresent: state !== undefined,
        })
      );

      const errCode = cookiePresent ? "INVALID_STATE" : "STATE_COOKIE_MISSING";
      const msg = cookiePresent
        ? "Invalid or expired OAuth state. Please try signing in again."
        : `Sign-in session cookie was not received. Start sign-in from ${frontendHost()} in a fresh tab and make sure cookies are enabled.`;
      if (wantsJson) {
        return res.status(400).json({ error: { code: errCode, message: msg } });
      }
      return res.redirect(`${frontendUrl}/?auth_error=${encodeURIComponent(msg)}`);
    }

    if (typeof code !== "string" || !code) {
      const msg = "Missing authorization code from GitHub.";
      if (wantsJson) {
        return res.status(400).json({ error: { code: "MISSING_CODE", message: msg } });
      }
      return res.redirect(`${frontendUrl}/?auth_error=${encodeURIComponent(msg)}`);
    }

    let tokenData: any;
    let user: any;
    try {
      tokenData = await githubAuthService.exchangeCodeForToken(code);
      user = await githubAuthService.fetchUserProfile(tokenData.accessToken);
    } catch (err: any) {
      console.error("[AUTH_CALLBACK_ERROR]", err?.message || err);
      const msg = err?.message || "Failed to complete GitHub sign-in.";
      const rawStatus = err?.status;
      const status =
        Number.isInteger(rawStatus) && rawStatus >= 400 && rawStatus <= 599 ? rawStatus : 500;
      if (wantsJson) {
        return res.status(status).json({
          error: { code: err?.code || "AUTH_FAILED", message: msg },
        });
      }
      return res.redirect(`${frontendUrl}/?auth_error=${encodeURIComponent(msg)}`);
    }

    const encryptedToken = encryptToken(tokenData.accessToken, config.session.encryptionKey);
    const sessionPayload = {
      user,
      encryptedToken,
      createdAt: Date.now(),
    };
    const signedSession = signSessionPayload(sessionPayload, config.session.secret);
    res.cookie(config.session.cookieName, signedSession, {
      ...authCookieOptions(),
      maxAge: config.session.maxAgeMs,
    });

    try {
      await albumService.initializeExistingRepo(tokenData.accessToken, user);
    } catch (err: any) {
      const expectedCodes = new Set([
        "LIBRARY_SETUP_REQUIRED",
        "APP_NOT_INSTALLED",
        "APP_PERMISSION_DENIED",
      ]);
      const setupCode = expectedCodes.has(err?.code) ? err.code : "UNKNOWN";
      const safeLogValue = (value: unknown) =>
        typeof value === "string" && /^[A-Za-z0-9_]+$/.test(value) ? value : "unknown";
      const status = Number.isInteger(err?.githubStatus)
        ? err.githubStatus
        : Number.isInteger(err?.status)
          ? err.status
          : "unknown";

      console.warn(
        `[AUTH_SETUP_WARN] stage=${safeLogValue(err?.stage)} method=${safeLogValue(err?.githubMethod)} path=${typeof err?.githubPath === "string" ? err.githubPath : "unknown"} status=${status} code=${setupCode}`
      );
      return res.redirect(
        `${frontendUrl}/?auth_success=1&setup=required&setup_code=${encodeURIComponent(setupCode)}`
      );
    }

    if (wantsJson) {
      return res.json({ authenticated: true, user });
    }

    return res.redirect(`${frontendUrl}/?auth_success=1`);
  }

  @Get("me")
  getCurrentUser(@Req() req: Request, @Res() res: Response) {
    if (!req.session || !req.user) {
      return res.json({ authenticated: false, user: null });
    }

    return res.json({
      authenticated: true,
      user: req.user,
    });
  }

  @Post("logout")
  @HttpCode(200)
  logout(@Req() _req: Request, @Res() res: Response) {
    res.clearCookie(config.session.cookieName, authCookieOptions());
    return res.json({ success: true, message: "Logged out successfully" });
  }

  @Post("disconnect")
  @HttpCode(200)
  @UseGuards(RequireAuthGuard)
  async disconnect(@Req() req: Request, @Res() res: Response) {
    const accessToken = getSessionAccessToken(req);
    res.clearCookie(config.session.cookieName, authCookieOptions());

    if (accessToken) {
      await githubAuthService.revokeToken(accessToken).catch(() => {});
    }

    return res.json({ success: true, message: "Disconnected successfully" });
  }
}
