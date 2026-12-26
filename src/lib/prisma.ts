import { PrismaPg } from "@prisma/adapter-pg";
import { attachDatabasePool } from "@vercel/functions";
import { Pool } from "pg";
import { PrismaClient } from "@/generated/prisma/client";

const globalForPrisma = global as unknown as {
  prisma: PrismaClient;
};

const createPrismaClient = () => {
  const pool = new Pool({ connectionString: process.env.DATABASE_URL });
  // 待機中の接続を残したまま Vercel の関数が一時停止すると、再開後に切断済みの接続を使って失敗する
  attachDatabasePool(pool);

  return new PrismaClient({
    // 無いと $disconnect() でプールが閉じず、scripts/ の終了が待機時間の分だけ遅れる
    adapter: new PrismaPg(pool, { disposeExternalPool: true }),
  });
};

const prisma = globalForPrisma.prisma || createPrismaClient();

if (process.env.NODE_ENV !== "production") globalForPrisma.prisma = prisma;

export default prisma;
