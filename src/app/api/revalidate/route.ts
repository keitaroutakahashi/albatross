import { timingSafeEqual } from "node:crypto";
import { revalidateAll } from "@/app/(private)/admin/_utils/action";
import { hashToken } from "@/lib/auth/token";

/** 合言葉の長さや一致した文字数が応答時間から分からないよう、ハッシュ同士を比べる */
const isSameSecret = (a: string, b: string) =>
  timingSafeEqual(Buffer.from(hashToken(a)), Buffer.from(hashToken(b)));

/**
 * DB を直接書き換えたスクリプトからの通知を受けて、公開ページを作り直す。
 * 管理画面での更新は Server Action の中で作り直すため、ここは通らない
 */
export const POST = (request: Request) => {
  const secret = process.env.REVALIDATE_SECRET;
  const authorization = request.headers.get("authorization") ?? "";

  if (!secret || !isSameSecret(authorization, `Bearer ${secret}`)) {
    return new Response(null, { status: 401 });
  }

  revalidateAll();

  return new Response(null, { status: 204 });
};
