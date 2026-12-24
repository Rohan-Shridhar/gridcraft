import { CanActivate, ExecutionContext, Injectable } from "@nestjs/common";
import type { Request } from "express";
import { apiError } from "../http/api-error";

@Injectable()
export class RequireAuthGuard implements CanActivate {
  canActivate(context: ExecutionContext): boolean {
    const req = context.switchToHttp().getRequest<Request>();
    if (!req.session || !req.user) {
      throw apiError(
        401,
        "UNAUTHORIZED",
        "You must be signed in to access this resource."
      );
    }
    return true;
  }
}
