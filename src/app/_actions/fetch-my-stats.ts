"use server";

import {
  getMyStats,
  type MyStatsResult,
} from "@/app/_features/members/api/get-my-stats";
import { isId } from "@/app/_utils/id";

/**
 * トップで、端末に保存した選手の成績を取得する Server Action。
 * Server Action は直接呼び出せる公開エンドポイントのため、ID として使える値だけを受け付ける。
 */
export const fetchMyStats = async (
  memberId: number,
): Promise<MyStatsResult> => {
  if (!isId(memberId)) {
    throw new Error("選手の ID が正しくありません");
  }

  return getMyStats(memberId);
};
