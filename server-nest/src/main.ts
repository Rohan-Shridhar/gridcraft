import "reflect-metadata";
import { Logger } from "@nestjs/common";
import { NestFactory } from "@nestjs/core";
import type { NestExpressApplication } from "@nestjs/platform-express";
import { AppModule } from "./app.module";
import { assertProductionSecrets, config } from "./config/env";
import { APP_VERSION } from "./config/version";
import { AllExceptionsFilter } from "./common/filters/all-exceptions.filter";

/**
 * Nest runs on 4001 by default so the Express backend (4000) can stay up for
 * side-by-side parity checks. Override with NEST_PORT.
 */
export const DEFAULT_NEST_PORT = 4001;

export function resolvePort(): number {
  const fromEnv = parseInt(process.env.NEST_PORT || process.env.NEST_SERVER_PORT || "", 10);
  return Number.isInteger(fromEnv) && fromEnv > 0 ? fromEnv : DEFAULT_NEST_PORT;
}

export async function createNestApp(): Promise<NestExpressApplication> {
  assertProductionSecrets(config);

  const app = await NestFactory.create<NestExpressApplication>(AppModule, {
    bodyParser: false,
    logger: ["error", "warn", "log"],
  });

  app.set("trust proxy", 1);
  app.useGlobalFilters(new AllExceptionsFilter());
  app.enableShutdownHooks();

  return app;
}

async function bootstrap(): Promise<void> {
  const app = await createNestApp();
  const port = resolvePort();

  await app.listen(port);

  const logger = new Logger("Bootstrap");
  logger.log(`[GridCraft Nest v${APP_VERSION}] Running on http://localhost:${port}`);
  logger.log(`[GridCraft Nest v${APP_VERSION}] Backend URL: ${config.backendUrl}`);
  logger.log(`[GridCraft Nest v${APP_VERSION}] Connected GitHub App: ${config.github.appName}`);
  logger.log(`[GridCraft Nest v${APP_VERSION}] Frontend URL: ${config.frontendUrl}`);
}

if (require.main === module) {
  bootstrap().catch((err) => {
    console.error("[BOOTSTRAP_ERROR]", err);
    process.exit(1);
  });
}
