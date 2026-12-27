"use server";

import {
  getMemberStats,
  type MemberStatsResult,
} from "@/app/_features/members/api/get-member-stats";

/**
 * 選手詳細で年度を切り替えたときに個人成績を再取得する Server Action。
 * Server Action は直接呼び出せる公開エンドポイントのため、選手の ID は整数だけを受け付ける。
 */
export const fetchMemberStats = async (
  memberId: number,
  season: string,
): Promise<MemberStatsResult> => {
  if (!Number.isInteger(memberId)) {
    throw new Error("選手の ID は整数で指定してください");
  }

  return getMemberStats(memberId, season);
};
