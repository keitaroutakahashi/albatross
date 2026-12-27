import {
  type BattingPlateAppearance,
  summarizeBatting,
} from "@/app/_utils/stats/batting-summary";
import { OUTS_PER_INNING } from "@/app/_utils/stats/innings";
import {
  type AchievedMilestone,
  findAchievedMilestones,
  GRAND_RULES,
  type RecordTotals,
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

type GrandGame<G> = {
  game: G;
  /** 選手の ID ごとの、この試合で届いた大記録。届いた選手だけを持つ */
  grand: Map<number, AchievedMilestone[]>;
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
 * 試合を順に積み上げ、チームと選手の通算と、試合ごとに届いた大記録を返す。
 * 助っ人の記録はチームの通算にだけ入れ、個人の記録としては扱わない。
 *
 * @param games 古い順の試合
 */
export const trackRecords = <G extends RecordGame>(games: G[]) => {
  let team: TeamRecordTotals = { wins: 0, hits: 0, runs: 0 };
  const members = new Map<number, RecordTotals>();
  const grandGames: GrandGame<G>[] = [];

  for (const game of games) {
    team = addTotals(team, summarizeTeamTotals(game));

    const grand: GrandGame<G>["grand"] = new Map();

    for (const gm of game.gameMembers) {
      if (gm.member.category === "guest") continue;

      const before = members.get(gm.memberId) ?? summarizeRecordTotals([]);
      const after = addTotals(before, summarizeRecordTotals([{ ...gm, game }]));
      members.set(gm.memberId, after);

      const milestones = findAchievedMilestones(GRAND_RULES, before, after);
      if (milestones.length > 0) grand.set(gm.memberId, milestones);
    }

    grandGames.push({ game, grand });
  }

  return { team, members, games: grandGames };
};
