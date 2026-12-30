import { getWebAuthnConfig } from "@/lib/auth/config";

const TIMEOUT_MS = 10_000;

/** 本番のサイトに、公開ページの作り直しを頼む。失敗したら例外を投げる */
export const requestRevalidate = async (): Promise<void> => {
  const secret = process.env.REVALIDATE_SECRET;
  if (!secret) throw new Error("REVALIDATE_SECRET の設定が必要です");

  const response = await fetch(
    new URL("/api/revalidate", getWebAuthnConfig().origin),
    {
      method: "POST",
      headers: { authorization: `Bearer ${secret}` },
      // 転送先に合言葉を送らない
      redirect: "error",
      signal: AbortSignal.timeout(TIMEOUT_MS),
    },
  );
  if (!response.ok) throw new Error(`HTTP ${response.status}`);
};

/** fetch の失敗は message が「fetch failed」だけで、理由は cause に入る */
export const toReason = (error: unknown): string => {
  if (!(error instanceof Error)) return String(error);
  return error.cause instanceof Error
    ? `${error.message}: ${error.cause.message}`
    : error.message;
};

/**
 * DB に保存した後に呼び、公開ページに反映する。
 * 保存は済んでいるため、失敗しても例外は投げず、手動で反映する方法を伝える
 */
export const reflectToSite = async (): Promise<void> => {
  // 開発サーバーはページを使い回さないため、知らせる必要がない
  if (process.env.NODE_ENV !== "production") return;

  try {
    await requestRevalidate();
    console.log("\n公開ページに反映しました");
  } catch (error) {
    console.error(
      `\n公開ページへの反映に失敗しました（${toReason(error)}）。DB への保存は済んでいます。\npnpm site:revalidate:production で反映してください`,
    );
  }
};
