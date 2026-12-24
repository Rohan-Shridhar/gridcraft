import { Controller, Delete, Get, HttpCode, Patch, Post, Put, Req, Res, UseGuards } from "@nestjs/common";
import type { Request, Response } from "express";
import { artworkService as artworkServiceImpl } from "../../services/artworkService";
const artworkService: any = artworkServiceImpl;
import { getSessionAccessToken } from "../../common/middleware/session.middleware";
import { params } from "../../common/http/params";
import { resolveBranch, resolveLibraryBranch } from "../../utils/githubClient";
import { RequireAuthGuard } from "../../common/guards/require-auth.guard";

async function branchFor(service: any, token: string, owner: string, req: Request) {
  if (!service.fetch) return resolveBranch(req) || "master";
  return resolveLibraryBranch(service.fetch, token, owner, resolveBranch(req));
}

/** Port of server/src/controllers/artworkController.js */
@Controller("api/v1/albums/:owner/:repo/stories/:storyId/artworks")
@UseGuards(RequireAuthGuard)
export class ArtworksController {
  @Get()
  async listArtworks(@Req() req: Request, @Res() res: Response) {
    const token = getSessionAccessToken(req);
    if (!token) {
      return res.status(401).json({
        error: { code: "UNAUTHORIZED", message: "Missing or invalid session token." },
      });
    }

    const { owner, repo, storyId } = params(req);
    const branch = await branchFor(artworkService, token, owner, req);
    const artworks = await artworkService.listArtworks(token, owner, repo, storyId, branch);
    return res.json({ artworks });
  }

  @Get(":artworkId")
  async getArtwork(@Req() req: Request, @Res() res: Response) {
    const token = getSessionAccessToken(req);
    if (!token) {
      return res.status(401).json({
        error: { code: "UNAUTHORIZED", message: "Missing or invalid session token." },
      });
    }

    const { owner, repo, storyId, artworkId } = params(req);
    const branch = await branchFor(artworkService, token, owner, req);
    const data = await artworkService.getArtwork(token, owner, repo, storyId, artworkId, branch);
    return res.json(data);
  }

  @Post()
  @HttpCode(201)
  async createArtwork(@Req() req: Request, @Res() res: Response) {
    const token = getSessionAccessToken(req);
    if (!token) {
      return res.status(401).json({
        error: { code: "UNAUTHORIZED", message: "Missing or invalid session token." },
      });
    }

    const { owner, repo, storyId } = params(req);
    const branch = await branchFor(artworkService, token, owner, req);
    const result = await artworkService.createArtwork(
      token,
      req.user,
      owner,
      repo,
      storyId,
      req.body,
      branch
    );
    return res.status(201).json(result);
  }

  @Put(":artworkId")
  async saveArtwork(@Req() req: Request, @Res() res: Response) {
    const token = getSessionAccessToken(req);
    if (!token) {
      return res.status(401).json({
        error: { code: "UNAUTHORIZED", message: "Missing or invalid session token." },
      });
    }

    const { owner, repo, storyId, artworkId } = params(req);
    const branch = await branchFor(artworkService, token, owner, req);
    const result = await artworkService.saveArtwork(
      token,
      req.user,
      owner,
      repo,
      storyId,
      artworkId,
      req.body,
      branch
    );
    return res.json(result);
  }

  @Delete(":artworkId")
  async deleteArtwork(@Req() req: Request, @Res() res: Response) {
    const token = getSessionAccessToken(req);
    if (!token) {
      return res.status(401).json({
        error: { code: "UNAUTHORIZED", message: "Missing or invalid session token." },
      });
    }

    const { owner, repo, storyId, artworkId } = params(req);
    const sha = req.body?.sha || req.query?.sha;
    const branch = await branchFor(artworkService, token, owner, req);
    const result = await artworkService.deleteArtwork(
      token,
      req.user,
      owner,
      repo,
      storyId,
      artworkId,
      sha,
      branch
    );
    return res.json(result);
  }

  @Get(":artworkId/commits")
  async getArtworkHistory(@Req() req: Request, @Res() res: Response) {
    const token = getSessionAccessToken(req);
    if (!token) {
      return res.status(401).json({
        error: { code: "UNAUTHORIZED", message: "Missing or invalid session token." },
      });
    }

    const { owner, repo, storyId, artworkId } = params(req);
    const branch = await branchFor(artworkService, token, owner, req);
    const commits = await artworkService.getArtworkHistory(
      token,
      owner,
      repo,
      storyId,
      artworkId,
      branch
    );
    return res.json({ commits });
  }

  @Patch(":artworkId")
  async renameArtwork(@Req() req: Request, @Res() res: Response) {
    const token = getSessionAccessToken(req);
    if (!token) {
      return res.status(401).json({
        error: { code: "UNAUTHORIZED", message: "Missing or invalid session token." },
      });
    }

    const { owner, repo, storyId, artworkId } = params(req);
    const branch = await branchFor(artworkService, token, owner, req);
    const result = await artworkService.renameArtwork(
      token,
      req.user,
      owner,
      repo,
      storyId,
      artworkId,
      {
        newName: req.body?.newName || req.body?.name,
        sha: req.body?.sha,
        branch,
      }
    );
    return res.json(result);
  }
}
