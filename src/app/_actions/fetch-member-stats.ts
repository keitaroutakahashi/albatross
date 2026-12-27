"use server";

import {
  getMemberStats,
  type MemberStatsResult,
} from "@/app/_features/members/api/get-member-stats";
import { isId } from "@/app/_utils/id";

/**
 * 選手詳細で年度を切り替えたときに個人成績を再取得する Server Action。
 * Server Action は直接呼び出せる公開エンドポイントのため、ID として使える値だけを受け付ける。
 */
export const fetchMemberStats = async (
  memberId: number,
  season: string,
): Promise<MemberStatsResult> => {
  if (!isId(memberId)) {
    throw new Error("選手の ID が正しくありません");
  }

  return getMemberStats(memberId, season);
};
