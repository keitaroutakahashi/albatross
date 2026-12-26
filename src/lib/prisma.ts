import { PrismaPg } from "@prisma/adapter-pg";
import { attachDatabasePool } from "@vercel/functions";
import { Pool } from "pg";
import { PrismaClient } from "@/generated/prisma/client";

const globalForPrisma = global as unknown as {
  prisma: PrismaClient;
};

const createPrismaClient = () => {
  const pool = new Pool({
    connectionString: process.env.DATABASE_URL,
    // 同時に起動した関数がそれぞれプールを持つ。既定の 10 本では、DB の接続数の上限を超えた
    max: 5,
  });
  // 待機中の接続を残したまま Vercel の関数が一時停止すると、DB の接続枠を使い続ける
  attachDatabasePool(pool);

  return new PrismaClient({
    // 無いと $disconnect() でプールが閉じず、scripts/ の終了が待機時間の分だけ遅れる
    adapter: new PrismaPg(pool, { disposeExternalPool: true }),
  });
};

const prisma = globalForPrisma.prisma || createPrismaClient();

if (process.env.NODE_ENV !== "production") globalForPrisma.prisma = prisma;

export default prisma;
