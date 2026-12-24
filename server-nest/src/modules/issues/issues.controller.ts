import { Controller, Get, HttpCode, Patch, Post, Req, Res, UseGuards } from "@nestjs/common";
import type { Request, Response } from "express";
import { issueService as issueServiceImpl } from "../../services/issueService";
const issueService: any = issueServiceImpl;
import { getSessionAccessToken } from "../../common/middleware/session.middleware";
import { params } from "../../common/http/params";
import { RequireAuthGuard } from "../../common/guards/require-auth.guard";

/** Port of server/src/controllers/issueController.js */
@Controller("api/v1/albums/:owner/:repo/issues")
@UseGuards(RequireAuthGuard)
export class IssuesController {
  @Get()
  async listIssues(@Req() req: Request, @Res() res: Response) {
    const token = getSessionAccessToken(req);
    if (!token) {
      return res.status(401).json({
        error: { code: "UNAUTHORIZED", message: "Missing or invalid session token." },
      });
    }
    const { owner, repo } = params(req);
    const data = await issueService.listIssues(token, owner, repo, {
      state: req.query.state,
      page: Math.max(1, parseInt(req.query.page as string, 10) || 1),
      perPage: Math.min(100, Math.max(1, parseInt(req.query.per_page as string, 10) || 20)),
      author: req.query.author,
      assignee: req.query.assignee,
      labels: req.query.labels,
      q: req.query.q,
    });
    return res.json(data);
  }

  @Get(":number")
  async getIssue(@Req() req: Request, @Res() res: Response) {
    const token = getSessionAccessToken(req);
    if (!token) {
      return res.status(401).json({
        error: { code: "UNAUTHORIZED", message: "Missing or invalid session token." },
      });
    }
    const { owner, repo, number } = params(req);
    const data = await issueService.getIssue(
      token,
      owner,
      repo,
      number,
      Math.max(1, parseInt(req.query.page as string, 10) || 1)
    );
    return res.json(data);
  }

  @Post()
  @HttpCode(201)
  async createIssue(@Req() req: Request, @Res() res: Response) {
    const token = getSessionAccessToken(req);
    if (!token) {
      return res.status(401).json({
        error: { code: "UNAUTHORIZED", message: "Missing or invalid session token." },
      });
    }
    const { owner, repo } = params(req);
    const result = await issueService.createIssue(token, owner, repo, req.user, req.body);
    return res.status(201).json(result);
  }

  @Patch(":number")
  async updateIssue(@Req() req: Request, @Res() res: Response) {
    const token = getSessionAccessToken(req);
    if (!token) {
      return res.status(401).json({
        error: { code: "UNAUTHORIZED", message: "Missing or invalid session token." },
      });
    }
    const { owner, repo, number } = params(req);
    const result = await issueService.updateIssue(token, owner, repo, req.user, number, req.body);
    return res.json(result);
  }

  @Post(":number/comments")
  @HttpCode(201)
  async addComment(@Req() req: Request, @Res() res: Response) {
    const token = getSessionAccessToken(req);
    if (!token) {
      return res.status(401).json({
        error: { code: "UNAUTHORIZED", message: "Missing or invalid session token." },
      });
    }
    const { owner, repo, number } = params(req);
    const result = await issueService.addComment(token, owner, repo, req.user, number, req.body?.body);
    return res.status(201).json(result);
  }
}
