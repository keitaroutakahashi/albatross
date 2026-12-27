import { statsMemberWhere } from "@/app/_features/members/api/member-filter";
import { formatAsYYYYMMDDWithDot } from "@/app/_utils/date/date";
import {
  type AchievedMilestone,
  getAchievedMilestones,
  getUpcomingMilestones,
  type UpcomingMilestone,
} from "@/app/_utils/stats/milestones";
import { summarizeRecordTotals } from "@/app/_utils/stats/record-totals";
import { getCurrentStreaks, type Streak } from "@/app/_utils/stats/streaks";
import prisma from "@/lib/prisma";

export type MemberRecordsResult = {
  /** 最後に出場した試合で届いた節目。無ければ null */
  achievement: {
    milestones: AchievedMilestone[];
    eventId: number;
    /** 表示用に整形した開催日（Server Action でも受け渡せるよう、文字列で持つ） */
    date: string;
    opponentName: string | null;
  } | null;
  /** 継続中の連続記録 */
  streaks: Streak[];
  /** 次に届きそうな通算の節目 */
  upcoming: UpcomingMilestone[];
};

/** 対象選手が出場した、終了した公式戦（古い順）。退団した選手・助っ人は空になる */
const getAppearances = (memberId: number) =>
  prisma.gameMember.findMany({
    where: {
      memberId,
      member: { ...statsMemberWhere, isActive: true },
      game: { gameType: "official", event: { status: "completed" } },
    },
    select: {
      stolenBases: true,
      plateAppearances: {
        select: { result: true, rbi: true, isScoringPosition: true },
      },
      pitchingResult: {
        select: {
          inningsPitched: true,
          partialOuts: true,
          strikeouts: true,
          isResponsible: true,
        },
      },
      game: {
        select: {
          eventId: true,
          result: true,
          opponent: { select: { name: true } },
          event: { select: { date: true } },
        },
      },
    },
    orderBy: [
      { game: { event: { date: "asc" } } },
      { game: { gameNumber: "asc" } },
    ],
  });

/**
 * 選手の節目と連続記録を取得する。
 * 集計対象は「終了した公式戦」（個人成績と同一条件）で、年度をまたいで通算する。
 */
export const getMemberRecords = async (
  memberId: number,
): Promise<MemberRecordsResult> => {
  const appearances = await getAppearances(memberId);
  const latest = appearances.at(-1);

  if (!latest) return { achievement: null, streaks: [], upcoming: [] };

  const totals = summarizeRecordTotals(appearances);
  const milestones = getAchievedMilestones(
    summarizeRecordTotals(appearances.slice(0, -1)),
    totals,
  );

  return {
    achievement:
      milestones.length > 0
        ? {
            milestones,
            eventId: latest.game.eventId,
            date: formatAsYYYYMMDDWithDot(latest.game.event.date),
            opponentName: latest.game.opponent?.name ?? null,
          }
        : null,
    streaks: getCurrentStreaks(
      appearances.map((a) => a.plateAppearances.map((pa) => pa.result)),
    ),
    upcoming: getUpcomingMilestones(totals),
  };
};
