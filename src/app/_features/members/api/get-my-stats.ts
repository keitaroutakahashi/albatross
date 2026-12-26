import {
  getMemberRecords,
  type MemberRecordsResult,
} from "@/app/_features/members/api/get-member-records";
import { getMemberStats } from "@/app/_features/members/api/get-member-stats";
import {
  formatAsYYYYMMDDWithDot,
  getCurrentSeason,
} from "@/app/_utils/date/date";
import {
  type BattingSummary,
  summarizeBatting,
} from "@/app/_utils/stats/batting-summary";
import { getGameTotals } from "@/app/_utils/stats/game-score";
import type { PitchingSummary } from "@/app/_utils/stats/pitching-summary";
import type { GameResult } from "@/generated/prisma/enums";
import prisma from "@/lib/prisma";

const RECENT_GAME_COUNT = 5;

export type RecentGame = {
  eventId: number;
  /** 表示用に整形した開催日 */
  date: string;
  opponentName: string | null;
  result: GameResult | null;
  /** 献上点を含めた合計。得点が未入力なら null */
  score: { team: number; opponent: number } | null;
  batting: Pick<
    BattingSummary,
    "plateAppearances" | "atBats" | "hits" | "homeRuns" | "rbi"
  >;
  stolenBases: number;
  /** 登板していなければ null */
  pitching: {
    inningsPitched: number;
    partialOuts: number | null;
    runs: number;
    strikeouts: number;
  } | null;
};

export type MyStatsResult = {
  season: string;
  batting: Pick<BattingSummary, "average" | "homeRuns" | "rbi">;
  stolenBases: number;
  /** 今シーズンの登板がなければ null */
  pitching: Pick<
    PitchingSummary,
    "era" | "wins" | "losses" | "outs" | "strikeouts"
  > | null;
  /** 新しい順。年度をまたぐ */
  recentGames: RecentGame[];
  records: MemberRecordsResult;
};

const getRecentAppearances = (memberId: number) =>
  prisma.gameMember.findMany({
    where: {
      memberId,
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
          runs: true,
          strikeouts: true,
        },
      },
      game: {
        select: {
          eventId: true,
          result: true,
          teamScore: true,
          opponentScore: true,
          teamForfeitedRuns: true,
          opponentForfeitedRuns: true,
          opponent: { select: { name: true } },
          event: { select: { date: true } },
        },
      },
    },
    orderBy: [
      { game: { event: { date: "desc" } } },
      { game: { gameNumber: "desc" } },
    ],
    take: RECENT_GAME_COUNT,
  });

type Appearance = Awaited<ReturnType<typeof getRecentAppearances>>[number];

const toRecentGame = ({
  game,
  plateAppearances,
  stolenBases,
  pitchingResult,
}: Appearance): RecentGame => {
  const batting = summarizeBatting(plateAppearances);

  return {
    eventId: game.eventId,
    date: formatAsYYYYMMDDWithDot(game.event.date),
    opponentName: game.opponent?.name ?? null,
    result: game.result,
    score: getGameTotals(game),
    batting: {
      plateAppearances: batting.plateAppearances,
      atBats: batting.atBats,
      hits: batting.hits,
      homeRuns: batting.homeRuns,
      rbi: batting.rbi,
    },
    stolenBases,
    pitching: pitchingResult,
  };
};

/**
 * トップに出す、選手 1 人分の成績を取得する。
 * 集計対象は「終了した公式戦」。今シーズンの成績は選手ページと食い違わないよう、同じ集計から取る。
 */
export const getMyStats = async (memberId: number): Promise<MyStatsResult> => {
  const [stats, appearances, records] = await Promise.all([
    getMemberStats(memberId, getCurrentSeason()),
    getRecentAppearances(memberId),
    getMemberRecords(memberId),
  ]);

  return {
    season: stats.season,
    batting: {
      average: stats.batting.average,
      homeRuns: stats.batting.homeRuns,
      rbi: stats.batting.rbi,
    },
    stolenBases: stats.stolenBases,
    pitching: stats.pitching && {
      era: stats.pitching.era,
      wins: stats.pitching.wins,
      losses: stats.pitching.losses,
      outs: stats.pitching.outs,
      strikeouts: stats.pitching.strikeouts,
    },
    recentGames: appearances.map(toRecentGame),
    records,
  };
};
