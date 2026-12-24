import { Module } from "@nestjs/common";
import { RequireAuthGuard } from "../../common/guards/require-auth.guard";
import { IssuesController } from "./issues.controller";

@Module({
  controllers: [IssuesController],
  providers: [RequireAuthGuard],
})
export class IssuesModule {}
