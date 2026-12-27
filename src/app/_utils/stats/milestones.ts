import { OUTS_PER_INNING } from "@/app/_utils/stats/innings";

/** 節目の対象になる個人の通算記録 */
export type RecordTotals = {
  hits: number;
  doubles: number;
  homeRuns: number;
  rbi: number;
  stolenBases: number;
  /** 勝利（投手） */
  wins: number;
  /** 奪三振（投手） */
  strikeouts: number;
  /** 投球回（アウト数換算） */
  outs: number;
  /** 出場試合 */
  games: number;
};

export type MilestoneStat = keyof RecordTotals;

/** 節目の決め方。投球回はアウト数で指定する */
type MilestoneRule = {
  /** interval ごとの節目より前に置く節目（小さい順）。1 は初安打などの最初の記録 */
  early: number[];
  interval: number;
};

/** 記録ごとの節目の決め方。並び順は、残りが同じときに優先する順 */
type MilestoneRules = Record<MilestoneStat, MilestoneRule>;

/** 選手ページとトップで使う節目 */
const MEMBER_PAGE_RULES: MilestoneRules = {
  hits: { early: [1, 5], interval: 10 },
  doubles: { early: [1, 5], interval: 10 },
  homeRuns: { early: [1, 5], interval: 10 },
  rbi: { early: [1, 5], interval: 10 },
  stolenBases: { early: [1, 5], interval: 10 },
  wins: { early: [1, 5], interval: 10 },
  strikeouts: { early: [1, 5], interval: 10 },
  outs: { early: [5 * OUTS_PER_INNING], interval: 10 * OUTS_PER_INNING },
  games: { early: [5], interval: 10 },
};

const MILESTONE_STATS = Object.keys(MEMBER_PAGE_RULES) as MilestoneStat[];

/** 残りがこの数以内なら「あと少し」とみなす */
const NEAR_REMAINING = 2;
/** 1 試合でまとめて増える記録は、ほかの記録より広く取る */
const WIDE_NEAR_REMAINING: Partial<Record<MilestoneStat, number>> = {
  strikeouts: 3,
  outs: 3 * OUTS_PER_INNING,
};

/** 「あと少し」の節目を出す最大件数 */
const UPCOMING_COUNT = 3;

export type UpcomingMilestone = {
  stat: MilestoneStat;
  /** 次の節目 */
  target: number;
  /** 今の通算 */
  current: number;
  remaining: number;
};

export type AchievedMilestone = {
  stat: MilestoneStat;
  /** 届いた節目。1 は初安打などの最初の記録 */
  target: number;
};

const getNextMilestone = (
  { early, interval }: MilestoneRule,
  value: number,
): number =>
  early.find((milestone) => milestone > value) ??
  (Math.floor(value / interval) + 1) * interval;

/** value までに届いた最も大きい節目。まだ無ければ 0 */
const getReachedMilestone = (
  { early, interval }: MilestoneRule,
  value: number,
): number =>
  value >= interval
    ? Math.floor(value / interval) * interval
    : (early.findLast((milestone) => milestone <= value) ?? 0);

/** 残りを、画面に出す単位で返す。アウト数のままだと、投球回だけ残りが 3 倍に見える */
const getDisplayRemaining = ({ stat, remaining }: UpcomingMilestone): number =>
  stat === "outs" ? remaining / OUTS_PER_INNING : remaining;

const compareByRemaining = (
  a: UpcomingMilestone,
  b: UpcomingMilestone,
): number =>
  getDisplayRemaining(a) - getDisplayRemaining(b) ||
  MILESTONE_STATS.indexOf(a.stat) - MILESTONE_STATS.indexOf(b.stat);

const isNear = ({ stat, remaining }: UpcomingMilestone): boolean =>
  remaining <= (WIDE_NEAR_REMAINING[stat] ?? NEAR_REMAINING);

/**
 * 次の節目を、残りが少ない順に返す。
 * まだ 0 の記録は、できていないことが目立つため対象にしない。
 */
const getNextMilestones = (
  rules: MilestoneRules,
  totals: RecordTotals,
): UpcomingMilestone[] =>
  MILESTONE_STATS.filter((stat) => totals[stat] > 0)
    .map((stat) => {
      const current = totals[stat];
      const target = getNextMilestone(rules[stat], current);

      return { stat, target, current, remaining: target - current };
    })
    .sort(compareByRemaining);

/**
 * 通算の節目まであと少しの記録を、残りが少ない順に返す。
 * あと少しの記録が無ければ、最も近い 1 件を返す。
 */
export const getUpcomingMilestones = (
  totals: RecordTotals,
): UpcomingMilestone[] => {
  const upcoming = getNextMilestones(MEMBER_PAGE_RULES, totals);
  const near = upcoming.filter(isNear).slice(0, UPCOMING_COUNT);

  return near.length > 0 ? near : upcoming.slice(0, 1);
};

/**
 * 通算が before から after に増えたときに届いた節目を返す。
 * 1 つの記録で複数の節目を越えたときは、最も大きい節目だけにする。
 */
export const getAchievedMilestones = (
  before: RecordTotals,
  after: RecordTotals,
): AchievedMilestone[] =>
  MILESTONE_STATS.flatMap((stat) => {
    const rule = MEMBER_PAGE_RULES[stat];
    const target = getReachedMilestone(rule, after[stat]);

    return target > getReachedMilestone(rule, before[stat])
      ? [{ stat, target }]
      : [];
  });
