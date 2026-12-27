import {
  type BattingPlateAppearance,
  summarizeBatting,
} from "@/app/_utils/stats/batting-summary";
import { OUTS_PER_INNING } from "@/app/_utils/stats/innings";
import {
  type AchievedMilestone,
  findAchievedMilestones,
  RECORDS_PAGE_RULES,
  type RecordTotals,
  TEAM_RULES,
  type TeamMilestoneStat,
  type TeamRecordTotals,
} from "@/app/_utils/stats/milestones";
import { resolvePitchingDecision } from "@/app/_utils/stats/pitching-decision";
import {
  summarizeTeamRecord,
  type TeamGameScore,
} from "@/app/_utils/stats/team-record";
import type { GameResult, MemberCategory } from "@/generated/prisma/enums";

export type Appearance = {
  stolenBases: number;
  plateAppearances: BattingPlateAppearance[];
  /** 登板していなければ null */
  pitchingResult: {
    inningsPitched: number;
    partialOuts: number | null;
    strikeouts: number;
    /** 責任投手か */
    isResponsible: boolean;
  } | null;
  game: { result: GameResult | null };
};

export const summarizeRecordTotals = (
  appearances: Appearance[],
): RecordTotals => {
  const { hits, doubles, homeRuns, rbi } = summarizeBatting(
    appearances.flatMap((a) => a.plateAppearances),
  );
  const totals: RecordTotals = {
    hits,
    doubles,
    homeRuns,
    rbi,
    stolenBases: 0,
    wins: 0,
    strikeouts: 0,
    outs: 0,
    games: appearances.length,
  };

  for (const { stolenBases, pitchingResult, game } of appearances) {
    totals.stolenBases += stolenBases;

    if (!pitchingResult) continue;

    const { inningsPitched, partialOuts, strikeouts, isResponsible } =
      pitchingResult;

    totals.strikeouts += strikeouts;
    totals.outs += inningsPitched * OUTS_PER_INNING + (partialOuts ?? 0);
    if (resolvePitchingDecision(isResponsible, game.result) === "win") {
      totals.wins += 1;
    }
  }

  return totals;
};

/** チームの 1 試合。出場した全員（助っ人を含む）の記録を持つ */
export type RecordGame = TeamGameScore & {
  gameMembers: (Omit<Appearance, "game"> & {
    memberId: number;
    member: { category: MemberCategory };
  })[];
};

type GameMilestones<G> = {
  game: G;
  team: AchievedMilestone<TeamMilestoneStat>[];
  /** 選手の ID ごとの節目。届いた選手だけを持つ */
  members: Map<number, AchievedMilestone[]>;
};

const addTotals = <S extends string>(
  a: Record<S, number>,
  b: Record<S, number>,
): Record<S, number> => {
  const total = { ...a };
  for (const stat in b) total[stat] += b[stat];

  return total;
};

/** チーム成績ページの通算と一致するよう、同じ集計を使う */
const summarizeTeamTotals = (game: RecordGame): TeamRecordTotals => {
  const { wins, runsScored } = summarizeTeamRecord([game]);
  const { hits } = summarizeBatting(
    game.gameMembers.flatMap((gm) => gm.plateAppearances),
  );

  return { wins, hits, runs: runsScored };
};

/**
 * 試合を順に積み上げ、チームと選手の通算と、試合ごとに届いた節目を返す。
 * 助っ人の記録はチームの通算にだけ入れ、個人の記録としては扱わない。
 *
 * @param games 古い順の試合
 */
export const trackRecords = <G extends RecordGame>(games: G[]) => {
  let team: TeamRecordTotals = { wins: 0, hits: 0, runs: 0 };
  const members = new Map<number, RecordTotals>();
  const gameMilestones: GameMilestones<G>[] = [];

  for (const game of games) {
    const teamBefore = team;
    team = addTotals(teamBefore, summarizeTeamTotals(game));

    const reached: GameMilestones<G>["members"] = new Map();

    for (const gm of game.gameMembers) {
      if (gm.member.category === "guest") continue;

      const before = members.get(gm.memberId) ?? summarizeRecordTotals([]);
      const after = addTotals(before, summarizeRecordTotals([{ ...gm, game }]));
      members.set(gm.memberId, after);

      const milestones = findAchievedMilestones(
        RECORDS_PAGE_RULES,
        before,
        after,
      );
      if (milestones.length > 0) reached.set(gm.memberId, milestones);
    }

    gameMilestones.push({
      game,
      team: findAchievedMilestones(TEAM_RULES, teamBefore, team),
      members: reached,
    });
  }

  return { team, members, games: gameMilestones };
};
