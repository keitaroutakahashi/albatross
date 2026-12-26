import { getBattingStats } from "@/app/_features/members/api/get-batting-stats";
import { getContributionStats } from "@/app/_features/members/api/get-contribution-stats";
import { getPitchingStats } from "@/app/_features/members/api/get-pitching-stats";
import {
  buildAwards,
  buildMemberReviews,
} from "@/app/_utils/stats/season-review";
import { summarizeTeamRecord } from "@/app/_utils/stats/team-record";
import prisma from "@/lib/prisma";

/** 指定シーズンの終了した公式戦（古い順） */
export const getSeasonGames = async (season: number) =>
  prisma.game.findMany({
    where: {
      gameType: "official",
      event: { status: "completed", season: { season } },
    },
    select: {
      eventId: true,
      result: true,
      teamScore: true,
      opponentScore: true,
      opponent: { select: { name: true } },
      event: { select: { date: true } },
    },
    orderBy: { event: { date: "asc" } },
  });

export type SeasonGame = Awaited<ReturnType<typeof getSeasonGames>>[number];

/** 最も点差をつけて勝った試合と、最も多く得点した試合（同じ試合なら 1 件にまとめる） */
const pickMemorableGames = (games: SeasonGame[]) => {
  const margin = (g: SeasonGame) => (g.teamScore ?? 0) - (g.opponentScore ?? 0);

  const biggestWin = games
    .filter((g) => g.result === "win")
    .toSorted((a, b) => margin(b) - margin(a))[0];
  const mostRuns = games
    .filter((g) => (g.teamScore ?? 0) > 0)
    .toSorted((a, b) => (b.teamScore ?? 0) - (a.teamScore ?? 0))[0];

  return [
    ...(biggestWin ? [{ label: "最大点差の勝利", game: biggestWin }] : []),
    ...(mostRuns && mostRuns.eventId !== biggestWin?.eventId
      ? [{ label: "最多得点", game: mostRuns }]
      : []),
  ];
};

export const getSeasonReview = async (season: number) => {
  const [games, batting, pitching, contribution] = await Promise.all([
    getSeasonGames(season),
    getBattingStats(season),
    getPitchingStats(season),
    getContributionStats(season),
  ]);

  const rows = {
    batting: batting.rows,
    pitching: pitching.rows,
    contribution: contribution.rows,
    eventCount: contribution.eventCount,
  };
  const awards = buildAwards(rows);

  return {
    season,
    record: summarizeTeamRecord(games),
    memorableGames: pickMemorableGames(games),
    awards,
    members: buildMemberReviews(rows, awards),
  };
};
