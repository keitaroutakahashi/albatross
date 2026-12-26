"use server";

import {
  getMyStats,
  type MyStatsResult,
} from "@/app/_features/members/api/get-my-stats";

/**
 * トップで、端末に保存した選手の成績を取得する Server Action。
 * Server Action は直接呼び出せる公開エンドポイントのため、選手の ID は整数だけを受け付ける。
 */
export const fetchMyStats = async (
  memberId: number,
): Promise<MyStatsResult> => {
  if (!Number.isInteger(memberId)) {
    throw new Error("選手の ID は整数で指定してください");
  }

  return getMyStats(memberId);
};
