import { Controller, Get } from "@nestjs/common";
import { config } from "../../config/env";
import { APP_NAME, APP_VERSION } from "../../config/version";

@Controller()
export class HealthController {
  @Get(["health", "api/v1/health"])
  health() {
    return {
      status: "ok",
      version: APP_VERSION,
      app: APP_NAME,
      githubApp: config.github.appName,
      timestamp: new Date().toISOString(),
    };
  }
}
