import { Controller, Get, HttpCode, Patch, Post, Put, Req, Res, UseGuards } from "@nestjs/common";
import type { Request, Response } from "express";
import { pullRequestService as pullRequestServiceImpl } from "../../services/pullRequestService";
const pullRequestService: any = pullRequestServiceImpl;
import { getSessionAccessToken } from "../../common/middleware/session.middleware";
import { params } from "../../common/http/params";
import { RequireAuthGuard } from "../../common/guards/require-auth.guard";

/** Port of server/src/controllers/pullRequestController.js */
@Controller("api/v1/albums/:owner/:repo/pulls")
@UseGuards(RequireAuthGuard)
export class PullsController {
  @Get()
  async listPulls(@Req() req: Request, @Res() res: Response) {
    const token = getSessionAccessToken(req);
    if (!token) {
      return res.status(401).json({
        error: { code: "UNAUTHORIZED", message: "Missing or invalid session token." },
      });
    }
    const { owner, repo } = params(req);
    const data = await pullRequestService.listPulls(token, owner, repo, {
      state: req.query.state,
      page: Math.max(1, parseInt(req.query.page as string, 10) || 1),
      perPage: Math.min(100, Math.max(1, parseInt(req.query.per_page as string, 10) || 20)),
    });
    return res.json(data);
  }

  @Get(":number")
  async getPull(@Req() req: Request, @Res() res: Response) {
    const token = getSessionAccessToken(req);
    if (!token) {
      return res.status(401).json({
        error: { code: "UNAUTHORIZED", message: "Missing or invalid session token." },
      });
    }
    const { owner, repo, number } = params(req);
    const commentsPage = Math.max(1, parseInt(req.query.page as string, 10) || 1);
    const data = await pullRequestService.getPull(token, owner, repo, req.user, number, commentsPage);
    return res.json(data);
  }

  @Post()
  @HttpCode(201)
  async createPull(@Req() req: Request, @Res() res: Response) {
    const token = getSessionAccessToken(req);
    if (!token) {
      return res.status(401).json({
        error: { code: "UNAUTHORIZED", message: "Missing or invalid session token." },
      });
    }
    const { owner, repo } = params(req);
    const result = await pullRequestService.createPull(token, owner, repo, req.user, req.body);
    return res.status(201).json(result);
  }

  @Patch(":number")
  async updatePull(@Req() req: Request, @Res() res: Response) {
    const token = getSessionAccessToken(req);
    if (!token) {
      return res.status(401).json({
        error: { code: "UNAUTHORIZED", message: "Missing or invalid session token." },
      });
    }
    const { owner, repo, number } = params(req);
    const result = await pullRequestService.updatePull(token, owner, repo, req.user, number, req.body);
    return res.json(result);
  }

  @Post(":number/reviews")
  @HttpCode(201)
  async submitReview(@Req() req: Request, @Res() res: Response) {
    const token = getSessionAccessToken(req);
    if (!token) {
      return res.status(401).json({
        error: { code: "UNAUTHORIZED", message: "Missing or invalid session token." },
      });
    }
    const { owner, repo, number } = params(req);
    const result = await pullRequestService.submitReview(
      token,
      owner,
      repo,
      req.user,
      number,
      req.body
    );
    return res.status(201).json(result);
  }

  @Post(":number/comments")
  @HttpCode(201)
  async commentOnPull(@Req() req: Request, @Res() res: Response) {
    const token = getSessionAccessToken(req);
    if (!token) {
      return res.status(401).json({
        error: { code: "UNAUTHORIZED", message: "Missing or invalid session token." },
      });
    }
    const { owner, repo, number } = params(req);
    const result = await pullRequestService.commentOnPull(
      token,
      owner,
      repo,
      req.user,
      number,
      req.body?.body
    );
    return res.status(201).json(result);
  }

  @Put(":number/merge")
  async mergePull(@Req() req: Request, @Res() res: Response) {
    const token = getSessionAccessToken(req);
    if (!token) {
      return res.status(401).json({
        error: { code: "UNAUTHORIZED", message: "Missing or invalid session token." },
      });
    }
    const { owner, repo, number } = params(req);
    const result = await pullRequestService.mergePull(token, owner, repo, req.user, number, req.body);
    return res.json(result);
  }
}
