import { Module } from "@nestjs/common";
import { RequireAuthGuard } from "../../common/guards/require-auth.guard";
import { AlbumsController } from "./albums.controller";

@Module({
  controllers: [AlbumsController],
  providers: [RequireAuthGuard],
})
export class AlbumsModule {}
