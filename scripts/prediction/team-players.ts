/** 自チームの選手の、年ごとの打撃・投手成績を DB から集める */
import { summarizeBatting } from "@/app/_utils/stats/batting-summary";
import { formatInnings } from "@/app/_utils/stats/innings";
import { resolvePitchingDecision } from "@/app/_utils/stats/pitching-decision";
import { summarizePitching } from "@/app/_utils/stats/pitching-summary";
import type { Prisma, PrismaClient } from "@/generated/prisma/client";
import type { Target } from "./target";

const playedInclude = {
  plateAppearances: true,
  pitchingResult: true,
  game: {
    select: {
      result: true,
      event: { select: { season: { select: { season: true } } } },
    },
  },
} satisfies Prisma.GameMemberInclude;

type PlayedGame = Prisma.GameMemberGetPayload<{
  include: typeof playedInclude;
}>;

const summarizeSeason = (season: number, played: PlayedGame[]) => {
  const batting = summarizeBatting(played.flatMap((r) => r.plateAppearances));
  const pitching = summarizePitching(
    played.flatMap((r) =>
      r.pitchingResult
        ? [
            {
              ...r.pitchingResult,
              decision: resolvePitchingDecision(
                r.pitchingResult.isResponsible,
                r.game.result,
              ),
            },
          ]
        : [],
    ),
  );

  return {
    season,
    games: played.length,
    stolenBases: played.reduce((sum, r) => sum + r.stolenBases, 0),
    batting: {
      plateAppearances: batting.plateAppearances,
      atBats: batting.atBats,
      hits: batting.hits,
      doubles: batting.doubles,
      triples: batting.triples,
      homeRuns: batting.homeRuns,
      rbi: batting.rbi,
      walks: batting.walks,
      strikeouts: batting.strikeouts,
      average: batting.average,
      onBasePercentage: batting.onBasePercentage,
      ops: batting.ops,
    },
    pitching:
      pitching.games === 0
        ? null
        : {
            games: pitching.games,
            innings: formatInnings(pitching.outs),
            strikeouts: pitching.strikeouts,
            walks: pitching.walks,
            hitByPitches: pitching.hitByPitches,
            hitsAllowed: pitching.hitsAllowed,
            runs: pitching.runs,
            era: pitching.era,
            whip: pitching.whip,
          },
  };
};

/** ts-league の選手名と同じ形にする。例: 山田(15) */
const nameWithNumber = ({
  name,
  uniformNumber,
}: Target["gameMembers"][number]["member"]) =>
  uniformNumber ? `${name}(${uniformNumber})` : name;

export const loadTeamPlayers = async (
  prisma: PrismaClient,
  gameMembers: Target["gameMembers"],
  seasons: number[],
  pastEvent: Prisma.EventWhereInput,
) => {
  const rows = await prisma.gameMember.findMany({
    where: {
      memberId: { in: gameMembers.map((gm) => gm.memberId) },
      game: { event: { ...pastEvent, season: { season: { in: seasons } } } },
    },
    include: playedInclude,
  });

  return gameMembers.map((gm) => ({
    name: nameWithNumber(gm.member),
    order: gm.battingOrder,
    position: gm.position,
    seasons: seasons.flatMap((season) => {
      const played = rows.filter(
        (r) =>
          r.memberId === gm.memberId && r.game.event.season.season === season,
      );
      return played.length > 0 ? [summarizeSeason(season, played)] : [];
    }),
  }));
};
