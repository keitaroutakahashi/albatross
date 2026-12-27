import type { TeamBasis } from "@/app/_features/predictions/schemas/prediction";
import {
  calculateBattingAverage,
  calculateRatePerPlateAppearance,
} from "@/app/_utils/stats/batting";
import { calcGameResult } from "@/app/_utils/stats/game-result";
import { calculateWalksAllowedRate } from "@/app/_utils/stats/pitching-rate";
import { summarizeTeamRecord } from "@/app/_utils/stats/team-record";
import type { TeamGame, TeamPlayers } from "../ts-league/parse-team";

/** 年間の成績を比べるのに必要な試合数 */
const MIN_GAMES_TO_COMPARE = 3;

/** 両チームとも試合数が足りる年を、今季・前年の順に選ぶ。どちらも足りなければ今季にする */
export const pickComparedSeason = (
  targetSeason: number,
  gamesByTeam: TeamGame[][],
): number =>
  [targetSeason, targetSeason - 1].find((season) =>
    gamesByTeam.every(
      (games) =>
        games.filter((g) => g.season === season).length >= MIN_GAMES_TO_COMPARE,
    ),
  ) ?? targetSeason;

const total = <T>(rows: T[], pick: (row: T) => number) =>
  rows.reduce((sum, row) => sum + pick(row), 0);

/** 1 年分の試合と個人成績から、チーム比較に出す値を求める */
export const toTeamBasis = (
  games: TeamGame[],
  { batters, pitchers }: TeamPlayers,
): TeamBasis => {
  const record = summarizeTeamRecord(
    games.map((g) => ({
      teamScore: g.runsFor,
      opponentScore: g.runsAgainst,
      result: calcGameResult(g.runsFor, g.runsAgainst),
    })),
  );
  // 個人成績はカップ戦を含み、リーグ戦の試合数とは分母が違う。最も多く出た選手の試合数で割る
  const playedGames = Math.max(0, ...batters.map((b) => b.games));

  return {
    games: record.games,
    wins: record.wins,
    losses: record.losses,
    draws: record.draws,
    runsForAverage: record.runsScoredAverage,
    runsAgainstAverage: record.runsAllowedAverage,
    battingAverage: calculateBattingAverage({
      hits: total(batters, (b) => b.hits),
      atBats: total(batters, (b) => b.atBats),
    }),
    walkRate: calculateRatePerPlateAppearance({
      count: total(batters, (b) => b.walks + b.hitByPitches),
      plateAppearances: total(batters, (b) => b.plateAppearances),
    }),
    walksAllowedRate: calculateWalksAllowedRate({
      outs: total(pitchers, (p) => p.outs),
      hitsAllowed: total(pitchers, (p) => p.hitsAllowed),
      walks: total(pitchers, (p) => p.walks + p.hitByPitches),
    }),
    stolenBasesPerGame:
      playedGames > 0
        ? total(batters, (b) => b.stolenBases) / playedGames
        : null,
  };
};
