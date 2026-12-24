import { Controller, Delete, Get, HttpCode, Patch, Post, Req, Res, UseGuards } from "@nestjs/common";
import type { Request, Response } from "express";
import { branchService as branchServiceImpl } from "../../services/branchService";
const branchService: any = branchServiceImpl;
import { ARTWORKS_REPOSITORY } from "../../services/albumService";
import { getSessionAccessToken } from "../../common/middleware/session.middleware";
import { params } from "../../common/http/params";
import { resolveBranch, resolveLibraryBranch } from "../../utils/githubClient";
import { RequireAuthGuard } from "../../common/guards/require-auth.guard";

function requireOwner(req: Request, res: Response, owner: string): boolean {
  if (req.user?.login?.toString().toLowerCase() === owner.toLowerCase()) return true;
  res.status(403).json({
    error: { code: "FORBIDDEN", message: "Only the library owner can manage its branches." },
  });
  return false;
}

async function branchFor(service: any, token: string, owner: string, branch?: string) {
  if (!service.fetch) return branch || "master";
  return resolveLibraryBranch(service.fetch, token, owner, branch);
}

/**
 * Port of server/src/controllers/branchController.js plus the album-level
 * `/compare` route that was mounted in albumRoutes.js.
 */
@Controller("api/v1/albums/:owner/:repo")
@UseGuards(RequireAuthGuard)
export class BranchesController {
  @Get("branches")
  async listBranches(@Req() req: Request, @Res() res: Response) {
    const token = getSessionAccessToken(req);
    if (!token) {
      return res.status(401).json({
        error: { code: "UNAUTHORIZED", message: "Missing or invalid session token." },
      });
    }
    const { owner } = params(req);
    const page = Math.max(1, parseInt(req.query.page as string, 10) || 1);
    const perPage = Math.min(100, Math.max(1, parseInt(req.query.per_page as string, 10) || 30));
    const data = await branchService.listBranches(token, owner, ARTWORKS_REPOSITORY, { page, perPage });
    return res.json(data);
  }

  @Post("branches")
  @HttpCode(201)
  async createBranch(@Req() req: Request, @Res() res: Response) {
    const token = getSessionAccessToken(req);
    if (!token) {
      return res.status(401).json({
        error: { code: "UNAUTHORIZED", message: "Missing or invalid session token." },
      });
    }
    const { owner } = params(req);
    if (!requireOwner(req, res, owner)) return;
    const result = await branchService.createBranch(token, owner, ARTWORKS_REPOSITORY, req.body);
    return res.status(201).json(result);
  }

  @Get("branches/compare")
  async compareBranch(@Req() req: Request, @Res() res: Response) {
    return this.handleCompare(req, res);
  }

  @Get("branches/commits")
  async listBranchCommits(@Req() req: Request, @Res() res: Response) {
    const token = getSessionAccessToken(req);
    if (!token) {
      return res.status(401).json({
        error: { code: "UNAUTHORIZED", message: "Missing or invalid session token." },
      });
    }
    const { owner } = params(req);
    const branch = await branchFor(branchService, token, owner, resolveBranch(req));
    const page = Math.max(1, parseInt(req.query.page as string, 10) || 1);
    const commits = await branchService.listCommits(token, owner, ARTWORKS_REPOSITORY, branch, { page });
    return res.json({ commits });
  }

  @Get("branches/:branch")
  async getBranch(@Req() req: Request, @Res() res: Response) {
    const token = getSessionAccessToken(req);
    if (!token) {
      return res.status(401).json({
        error: { code: "UNAUTHORIZED", message: "Missing or invalid session token." },
      });
    }
    const { owner, branch } = params(req);
    const resolvedBranch = await branchFor(branchService, token, owner, branch);
    const data = await branchService.getBranch(token, owner, ARTWORKS_REPOSITORY, resolvedBranch);
    return res.json(data);
  }

  @Patch("branches/:branch")
  async renameBranch(@Req() req: Request, @Res() res: Response) {
    const token = getSessionAccessToken(req);
    if (!token) {
      return res.status(401).json({
        error: { code: "UNAUTHORIZED", message: "Missing or invalid session token." },
      });
    }
    const { owner, branch } = params(req);
    if (!requireOwner(req, res, owner)) return;
    const result = await branchService.renameBranch(
      token,
      owner,
      ARTWORKS_REPOSITORY,
      branch,
      req.body
    );
    return res.json(result);
  }

  @Delete("branches/:branch")
  async deleteBranch(@Req() req: Request, @Res() res: Response) {
    const token = getSessionAccessToken(req);
    if (!token) {
      return res.status(401).json({
        error: { code: "UNAUTHORIZED", message: "Missing or invalid session token." },
      });
    }
    const { owner, branch } = params(req);
    if (!requireOwner(req, res, owner)) return;
    const result = await branchService.deleteBranch(token, owner, ARTWORKS_REPOSITORY, branch);
    return res.json(result);
  }

  /** Album-level compare: GET /api/v1/albums/:owner/:repo/compare */
  @Get("compare")
  async compare(@Req() req: Request, @Res() res: Response) {
    return this.handleCompare(req, res);
  }

  private async handleCompare(req: Request, res: Response) {
    const token = getSessionAccessToken(req);
    if (!token) {
      return res.status(401).json({
        error: { code: "UNAUTHORIZED", message: "Missing or invalid session token." },
      });
    }
    const { owner } = params(req);
    const base = await branchFor(
      branchService,
      token,
      owner,
      (req.query.base as string) || (req.params as any).base
    );
    const head = (req.query.head as string) || (req.params as any).head;
    if (!head) {
      return res
        .status(400)
        .json({ error: { code: "VALIDATION_ERROR", message: "head branch is required" } });
    }
    const data = await branchService.compare(token, owner, ARTWORKS_REPOSITORY, base, head);
    return res.json(data);
  }
}
