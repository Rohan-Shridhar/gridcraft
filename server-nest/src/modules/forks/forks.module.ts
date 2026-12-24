import { Module } from "@nestjs/common";
import { RequireAuthGuard } from "../../common/guards/require-auth.guard";
import { ForksController } from "./forks.controller";

@Module({
  controllers: [ForksController],
  providers: [RequireAuthGuard],
})
export class ForksModule {}
