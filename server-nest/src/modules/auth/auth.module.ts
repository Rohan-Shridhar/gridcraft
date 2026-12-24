import { Module } from "@nestjs/common";
import { RequireAuthGuard } from "../../common/guards/require-auth.guard";
import { AuthController } from "./auth.controller";

@Module({
  controllers: [AuthController],
  providers: [RequireAuthGuard],
})
export class AuthModule {}
