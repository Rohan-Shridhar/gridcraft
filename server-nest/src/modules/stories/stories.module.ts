import { Module } from "@nestjs/common";
import { RequireAuthGuard } from "../../common/guards/require-auth.guard";
import { StoriesController } from "./stories.controller";

@Module({
  controllers: [StoriesController],
  providers: [RequireAuthGuard],
})
export class StoriesModule {}
