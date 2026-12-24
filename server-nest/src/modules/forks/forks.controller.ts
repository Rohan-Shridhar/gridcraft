import { Controller, Get, HttpCode, Post, Req, Res, UseGuards } from "@nestjs/common";
import type { Request, Response } from "express";
import { forkService as forkServiceImpl } from "../../services/forkService";
const forkService: any = forkServiceImpl;
import { getSessionAccessToken } from "../../common/middleware/session.middleware";
import { params } from "../../common/http/params";
import { RequireAuthGuard } from "../../common/guards/require-auth.guard";

/** Port of server/src/controllers/forkController.js (album forks + GET /api/v1/forks) */
@Controller("api/v1")
@UseGuards(RequireAuthGuard)
export class ForksController {
  @Post("albums/:owner/:repo/forks")
  @HttpCode(201)
  async forkAlbum(@Req() req: Request, @Res() res: Response) {
    const token = getSessionAccessToken(req);
    if (!token) {
      return res.status(401).json({
        error: { code: "UNAUTHORIZED", message: "Missing or invalid session token." },
      });
    }
    const { owner, repo } = params(req);
    const result = await forkService.forkAlbum(token, req.user, owner, repo);
    return res.status(201).json(result);
  }

  @Get("forks")
  async listUserForks(@Req() req: Request, @Res() res: Response) {
    const token = getSessionAccessToken(req);
    if (!token) {
      return res.status(401).json({
        error: { code: "UNAUTHORIZED", message: "Missing or invalid session token." },
      });
    }
    const page = Math.max(1, parseInt(req.query.page as string, 10) || 1);
    const perPage = Math.min(100, Math.max(1, parseInt(req.query.per_page as string, 10) || 30));
    const data = await forkService.listUserForks(token, req.user, { page, perPage });
    return res.json(data);
  }
}
