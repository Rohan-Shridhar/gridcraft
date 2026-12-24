import { Module } from "@nestjs/common";
import { RequireAuthGuard } from "../../common/guards/require-auth.guard";
import { BranchesController } from "./branches.controller";

@Module({
  controllers: [BranchesController],
  providers: [RequireAuthGuard],
})
export class BranchesModule {}
