/**
 * 本番の公開ページを作り直す。
 * 取り込みなどのスクリプトが反映に失敗したときと、DB を直接直したときに使う。
 *
 *   pnpm site:revalidate:production
 */
import { requestRevalidate, toReason } from "./site/revalidate";

try {
  await requestRevalidate();
  console.log("公開ページに反映しました");
} catch (error) {
  console.error(`公開ページへの反映に失敗しました（${toReason(error)}）`);
  process.exitCode = 1;
}
