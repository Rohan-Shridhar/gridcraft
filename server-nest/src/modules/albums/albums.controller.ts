import { Controller, Delete, Get, HttpCode, Patch, Post, Req, Res, UseGuards } from "@nestjs/common";
import type { Request, Response } from "express";
import { albumService as albumServiceImpl } from "../../services/albumService";
const albumService: any = albumServiceImpl;
import { getSessionAccessToken } from "../../common/middleware/session.middleware";
import { params } from "../../common/http/params";
import { resolveLibraryBranch } from "../../utils/githubClient";
import { RequireAuthGuard } from "../../common/guards/require-auth.guard";

async function branchFor(service: any, token: string, owner: string, branch?: string) {
  if (!service.fetch) return branch || "master";
  return resolveLibraryBranch(service.fetch, token, owner, branch);
}

/** Port of server/src/controllers/albumController.js */
@Controller("api/v1/albums")
@UseGuards(RequireAuthGuard)
export class AlbumsController {
  @Get()
  async listAlbums(@Req() req: Request, @Res() res: Response) {
    const token = getSessionAccessToken(req);
    if (!token) {
      return res.status(401).json({
        error: { code: "UNAUTHORIZED", message: "Missing or invalid session token." },
      });
    }

    const page = Math.max(1, parseInt(req.query.page as string, 10) || 1);
    const perPage = Math.min(100, Math.max(1, parseInt(req.query.per_page as string, 10) || 30));

    const data = await albumService.listAlbums(token, { page, perPage, user: req.user });
    return res.json(data);
  }

  @Post()
  @HttpCode(201)
  async createAlbum(@Req() req: Request, @Res() res: Response) {
    const token = getSessionAccessToken(req);
    if (!token) {
      return res.status(401).json({
        error: { code: "UNAUTHORIZED", message: "Missing or invalid session token." },
      });
    }

    const result = await albumService.createAlbum(token, req.user, req.body);
    return res.status(201).json(result);
  }

  @Get(":owner/:repo")
  async getAlbum(@Req() req: Request, @Res() res: Response) {
    const token = getSessionAccessToken(req);
    if (!token) {
      return res.status(401).json({
        error: { code: "UNAUTHORIZED", message: "Missing or invalid session token." },
      });
    }

    const { owner, repo } = params(req);
    const data = await albumService.getAlbum(token, owner, repo);
    return res.json(data);
  }

  @Patch(":owner/:repo")
  async updateAlbum(@Req() req: Request, @Res() res: Response) {
    const token = getSessionAccessToken(req);
    if (!token) {
      return res.status(401).json({
        error: { code: "UNAUTHORIZED", message: "Missing or invalid session token." },
      });
    }

    const { owner, repo } = params(req);
    const data = await albumService.updateAlbum(token, req.user, owner, repo, req.body);
    return res.json(data);
  }

  @Delete(":owner/:repo")
  async deleteAlbum(@Req() req: Request, @Res() res: Response) {
    const token = getSessionAccessToken(req);
    if (!token) {
      return res.status(401).json({
        error: { code: "UNAUTHORIZED", message: "Missing or invalid session token." },
      });
    }

    const { owner, repo } = params(req);
    const { confirmName } = req.body || {};

    const data = await albumService.deleteAlbum(token, req.user, owner, repo, confirmName);
    return res.json(data);
  }

  @Get(":owner/:repo/commits")
  async listCommits(@Req() req: Request, @Res() res: Response) {
    const token = getSessionAccessToken(req);
    if (!token) {
      return res.status(401).json({
        error: { code: "UNAUTHORIZED", message: "Missing or invalid session token." },
      });
    }

    const { owner, repo } = params(req);
    const branch = await branchFor(albumService, token, owner, req.query.branch as string);
    const commits = await albumService.listCommits(token, owner, repo, branch);
    return res.json({ commits });
  }

  @Get(":owner/:repo/tree")
  async getTree(@Req() req: Request, @Res() res: Response) {
    const token = getSessionAccessToken(req);
    if (!token) {
      return res.status(401).json({
        error: { code: "UNAUTHORIZED", message: "Missing or invalid session token." },
      });
    }

    const { owner, repo } = params(req);
    const branch = await branchFor(albumService, token, owner, req.query.branch as string);
    const tree = await albumService.getTree(token, owner, repo, branch);
    return res.json({ tree });
  }

  @Post(":owner/:repo/initialize")
  @HttpCode(200)
  async initializeRepo(@Req() req: Request, @Res() res: Response) {
    const token = getSessionAccessToken(req);
    if (!token) {
      return res.status(401).json({
        error: { code: "UNAUTHORIZED", message: "Missing or invalid session token." },
      });
    }

    const { owner, repo } = params(req);
    const result = await albumService.initializeExistingRepo(token, req.user, owner, repo);
    return res.json(result);
  }
}
