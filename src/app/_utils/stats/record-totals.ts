import {
  type BattingPlateAppearance,
  summarizeBatting,
} from "@/app/_utils/stats/batting-summary";
import { OUTS_PER_INNING } from "@/app/_utils/stats/innings";
import type { RecordTotals } from "@/app/_utils/stats/milestones";
import { resolvePitchingDecision } from "@/app/_utils/stats/pitching-decision";
import type { GameResult } from "@/generated/prisma/enums";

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
