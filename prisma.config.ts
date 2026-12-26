import { config } from "dotenv";
import { defineConfig } from "prisma/config";

config({ path: ".env.local" });

export default defineConfig({
  schema: "prisma/schema.prisma",
  migrations: {
    path: "prisma/migrations",
    seed: "tsx prisma/seed.ts",
  },
  datasource: {
    // 本番の DATABASE_URL はプール経由で、マイグレーションに使うと失敗することがある
    url: process.env.DIRECT_URL || process.env.DATABASE_URL,
  },
});
