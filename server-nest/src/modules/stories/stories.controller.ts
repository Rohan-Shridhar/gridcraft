import { Controller, Delete, Get, HttpCode, Patch, Post, Put, Req, Res, UseGuards } from "@nestjs/common";
import type { Request, Response } from "express";
import { storyService as storyServiceImpl } from "../../services/storyService";
const storyService: any = storyServiceImpl;
import { getSessionAccessToken } from "../../common/middleware/session.middleware";
import { params } from "../../common/http/params";
import { resolveBranch, resolveLibraryBranch } from "../../utils/githubClient";
import { RequireAuthGuard } from "../../common/guards/require-auth.guard";

async function branchFor(service: any, token: string, owner: string, req: Request) {
  if (!service.fetch) return resolveBranch(req) || "master";
  return resolveLibraryBranch(service.fetch, token, owner, resolveBranch(req));
}

/** Port of server/src/controllers/storyController.js */
@Controller("api/v1/albums/:owner/:repo/stories")
@UseGuards(RequireAuthGuard)
export class StoriesController {
  @Get()
  async listStories(@Req() req: Request, @Res() res: Response) {
    const token = getSessionAccessToken(req);
    if (!token) {
      return res.status(401).json({
        error: { code: "UNAUTHORIZED", message: "Missing or invalid session token." },
      });
    }
    const { owner, repo } = params(req);
    const branch = await branchFor(storyService, token, owner, req);
    const stories = await storyService.listStories(token, owner, repo, branch);
    return res.json({ stories });
  }

  @Get(":storyId")
  async getStory(@Req() req: Request, @Res() res: Response) {
    const token = getSessionAccessToken(req);
    if (!token) {
      return res.status(401).json({
        error: { code: "UNAUTHORIZED", message: "Missing or invalid session token." },
      });
    }
    const { owner, repo, storyId } = params(req);
    const branch = await branchFor(storyService, token, owner, req);
    const data = await storyService.getStory(token, owner, repo, storyId, branch);
    return res.json(data);
  }

  @Post()
  @HttpCode(201)
  async createStory(@Req() req: Request, @Res() res: Response) {
    const token = getSessionAccessToken(req);
    if (!token) {
      return res.status(401).json({
        error: { code: "UNAUTHORIZED", message: "Missing or invalid session token." },
      });
    }
    const { owner, repo } = params(req);
    const branch = await branchFor(storyService, token, owner, req);
    const result = await storyService.createStory(token, req.user, owner, repo, req.body, branch);
    return res.status(201).json(result);
  }

  @Put(":storyId")
  async saveStory(@Req() req: Request, @Res() res: Response) {
    const token = getSessionAccessToken(req);
    if (!token) {
      return res.status(401).json({
        error: { code: "UNAUTHORIZED", message: "Missing or invalid session token." },
      });
    }
    const { owner, repo, storyId } = params(req);
    const branch = await branchFor(storyService, token, owner, req);
    const result = await storyService.saveStory(token, req.user, owner, repo, storyId, req.body, branch);
    return res.json(result);
  }

  @Delete(":storyId")
  async deleteStory(@Req() req: Request, @Res() res: Response) {
    const token = getSessionAccessToken(req);
    if (!token) {
      return res.status(401).json({
        error: { code: "UNAUTHORIZED", message: "Missing or invalid session token." },
      });
    }
    const { owner, repo, storyId } = params(req);
    const branch = await branchFor(storyService, token, owner, req);
    const result = await storyService.deleteStory(
      token,
      req.user,
      owner,
      repo,
      storyId,
      req.body?.sha,
      branch
    );
    return res.json(result);
  }

  @Post(":storyId/frames")
  @HttpCode(200)
  async addFrame(@Req() req: Request, @Res() res: Response) {
    const token = getSessionAccessToken(req);
    if (!token) {
      return res.status(401).json({
        error: { code: "UNAUTHORIZED", message: "Missing or invalid session token." },
      });
    }
    const { owner, repo, storyId } = params(req);
    const branch = await branchFor(storyService, token, owner, req);
    const result = await storyService.addFrame(
      token,
      req.user,
      owner,
      repo,
      storyId,
      req.body,
      req.body?.sha,
      branch
    );
    return res.json(result);
  }

  @Patch(":storyId/frames/order")
  async reorderFrames(@Req() req: Request, @Res() res: Response) {
    const token = getSessionAccessToken(req);
    if (!token) {
      return res.status(401).json({
        error: { code: "UNAUTHORIZED", message: "Missing or invalid session token." },
      });
    }
    const { owner, repo, storyId } = params(req);
    const branch = await branchFor(storyService, token, owner, req);
    const result = await storyService.reorderFrames(
      token,
      req.user,
      owner,
      repo,
      storyId,
      req.body?.frameIds || req.body?.order || [],
      req.body?.sha,
      branch
    );
    return res.json(result);
  }
}
