import { MiddlewareConsumer, Module, NestModule, RequestMethod } from "@nestjs/common";
import cookieParser from "cookie-parser";
import cors from "cors";
import { json, urlencoded, type RequestHandler } from "express";
import { config } from "./config/env";
import { apiError } from "./common/http/api-error";
import { RequestLoggerMiddleware } from "./common/middleware/request-logger.middleware";
import { SessionMiddleware } from "./common/middleware/session.middleware";
import { AuthScopeMiddleware } from "./common/middleware/auth-scope.middleware";
import { RequireAuthGuard } from "./common/guards/require-auth.guard";
import { HealthModule } from "./modules/health/health.module";
import { AuthModule } from "./modules/auth/auth.module";
import { AlbumsModule } from "./modules/albums/albums.module";
import { StoriesModule } from "./modules/stories/stories.module";
import { ArtworksModule } from "./modules/artworks/artworks.module";
import { BranchesModule } from "./modules/branches/branches.module";
import { IssuesModule } from "./modules/issues/issues.module";
import { PullsModule } from "./modules/pulls/pulls.module";
import { ForksModule } from "./modules/forks/forks.module";

const parseJson = json({ limit: "2mb" });
const parseRequestBody: RequestHandler = (req, res, next) => {
  // Nest turns parser errors into generic BadRequestExceptions, losing their type.
  parseJson(req, res, (error) => {
    if (error?.type === "entity.parse.failed") {
      return next(apiError(400, "REQUEST_FAILED", "Request body must be valid JSON."));
    }
    next(error);
  });
};

const allowedOrigins = () => [
  config.frontendUrl,
  "http://localhost:5173",
  "http://127.0.0.1:5173",
];

@Module({
  imports: [
    HealthModule,
    AuthModule,
    AlbumsModule,
    StoriesModule,
    ArtworksModule,
    BranchesModule,
    IssuesModule,
    PullsModule,
    ForksModule,
  ],
  providers: [RequireAuthGuard],
  exports: [RequireAuthGuard],
})
export class AppModule implements NestModule {
  configure(consumer: MiddlewareConsumer): void {
    const origins = allowedOrigins();

    consumer
      .apply(
        cors({
          origin: (origin, callback) =>
            callback(null, !origin || origins.includes(origin)),
          credentials: true,
        }) as any,
        cookieParser() as any,
        parseRequestBody,
        urlencoded({ extended: true }) as any,
        RequestLoggerMiddleware,
        SessionMiddleware,
        AuthScopeMiddleware
      )
      .forRoutes({ path: "*", method: RequestMethod.ALL });
  }
}
