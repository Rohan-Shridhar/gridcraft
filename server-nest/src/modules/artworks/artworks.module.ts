import { Module } from "@nestjs/common";
import { RequireAuthGuard } from "../../common/guards/require-auth.guard";
import { ArtworksController } from "./artworks.controller";

@Module({
  controllers: [ArtworksController],
  providers: [RequireAuthGuard],
})
export class ArtworksModule {}
