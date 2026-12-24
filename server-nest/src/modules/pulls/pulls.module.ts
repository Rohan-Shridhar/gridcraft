import { Module } from "@nestjs/common";
import { RequireAuthGuard } from "../../common/guards/require-auth.guard";
import { PullsController } from "./pulls.controller";

@Module({
  controllers: [PullsController],
  providers: [RequireAuthGuard],
})
export class PullsModule {}
