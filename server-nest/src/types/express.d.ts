/**
 * Request augmentation matching the Express backend's `req.session` / `req.user`.
 * Populated by SessionMiddleware (see common/middleware/session.middleware.ts).
 */
export interface GridCraftSessionUser {
  id?: number | string;
  login?: string;
  name?: string;
  avatarUrl?: string;
  email?: string | null;
  [key: string]: unknown;
}

export interface GridCraftSession {
  user: GridCraftSessionUser;
  encryptedToken: string;
  createdAt: number;
}

declare module "express-serve-static-core" {
  interface Request {
    session?: GridCraftSession | null;
    user?: GridCraftSessionUser | null;
  }
}
