import { OUTS_PER_GAME } from "@/app/_utils/stats/era";

/**
 * 7 イニングあたりの個数（K/7・BB/7）を算出する。
 * 防御率と同じく、草野球の 7 イニング制に合わせて 9 イニングではなく 7 イニング基準にする。
 * アウトを 1 つも取っていない（`outs` が 0）ときは `null` を返す。
 */
export const calculatePerSevenInnings = ({
  count,
  outs,
}: {
  count: number;
  outs: number;
}): number | null => (outs > 0 ? (count * OUTS_PER_GAME) / outs : null);

/** K/BB（奪三振 ÷ 与四球）を算出する。与四球が 0 のときは `null` を返す。 */
export const calculateStrikeoutWalkRatio = ({
  strikeouts,
  walks,
}: {
  strikeouts: number;
  walks: number;
}): number | null => (walks > 0 ? strikeouts / walks : null);

/**
 * 非自責割合（非自責点 ÷ 失点）を算出する。守備の乱れなどで失った点の割合。
 * 失点が 0 のときは `null` を返す。
 */
export const calculateUnearnedRunRate = ({
  unearnedRuns,
  runs,
}: {
  unearnedRuns: number;
  runs: number;
}): number | null => (runs > 0 ? unearnedRuns / runs : null);

/**
 * 与四死球率（与四死球 ÷ 対戦した打者）を算出する。
 * 打者の人数はアウト・被安打・四死球の合計とする（失策で出た打者は含まない）。
 */
export const calculateWalksAllowedRate = ({
  outs,
  hitsAllowed,
  walks,
}: {
  outs: number;
  hitsAllowed: number;
  /** 与四球 + 与死球 */
  walks: number;
}): number | null => {
  const batters = outs + hitsAllowed + walks;
  return batters > 0 ? walks / batters : null;
};
