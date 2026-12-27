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

export type TeamRecordTotals = {
  wins: number;
  hits: number;
  /** 得点（献上点は含まない） */
  runs: number;
};

export type MilestoneStat = keyof RecordTotals;
export type TeamMilestoneStat = keyof TeamRecordTotals;
export type RecordStat = MilestoneStat | TeamMilestoneStat;

/** 節目の決め方。投球回はアウト数で指定する */
type MilestoneRule = {
  /** interval ごとの節目より前に置く節目（小さい順）。1 は初安打などの最初の記録 */
  early: number[];
  interval: number;
};

/** 記録ごとの節目の決め方。並び順は、残りが同じときに優先する順 */
type MilestoneRules<S extends RecordStat> = Record<S, MilestoneRule>;

/** 選手ページとトップで使う節目 */
const MEMBER_PAGE_RULES: MilestoneRules<MilestoneStat> = {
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

/**
 * 記録ページで使う選手の節目。全員分を並べるため、初安打などの小さい節目は置かない。
 * 数が増えにくい二塁打・本塁打・勝利だけ、間隔を狭くする。
 */
export const RECORDS_PAGE_RULES: MilestoneRules<MilestoneStat> = {
  hits: { early: [], interval: 10 },
  doubles: { early: [], interval: 5 },
  homeRuns: { early: [], interval: 5 },
  rbi: { early: [], interval: 10 },
  stolenBases: { early: [], interval: 10 },
  wins: { early: [], interval: 5 },
  strikeouts: { early: [], interval: 10 },
  outs: { early: [], interval: 10 * OUTS_PER_INNING },
  games: { early: [], interval: 10 },
};

/** 大記録の節目。記録ページの節目の一部になるよう、間隔はその倍数にする */
export const GRAND_RULES: MilestoneRules<MilestoneStat> = {
  hits: { early: [], interval: 50 },
  doubles: { early: [], interval: 10 },
  homeRuns: { early: [], interval: 10 },
  rbi: { early: [], interval: 50 },
  stolenBases: { early: [], interval: 50 },
  wins: { early: [], interval: 10 },
  strikeouts: { early: [], interval: 50 },
  outs: { early: [], interval: 50 * OUTS_PER_INNING },
  games: { early: [], interval: 50 },
};

export const TEAM_RULES: MilestoneRules<TeamMilestoneStat> = {
  wins: { early: [], interval: 10 },
  hits: { early: [], interval: 50 },
  runs: { early: [], interval: 50 },
};

const getStats = <S extends RecordStat>(rules: MilestoneRules<S>) =>
  Object.keys(rules) as S[];

const MILESTONE_STATS = getStats(MEMBER_PAGE_RULES);

/** 残りがこの数以内なら「あと少し」とみなす */
const NEAR_REMAINING = 2;
/** 1 試合でまとめて増える記録は、ほかの記録より広く取る */
const WIDE_NEAR_REMAINING: Partial<Record<MilestoneStat, number>> = {
  strikeouts: 3,
  outs: 3 * OUTS_PER_INNING,
};

/** 残りがこの数以内なら「リーチ」とみなす。投球回はイニングで数える */
const REACH_REMAINING = 1;

/** 「あと少し」の節目を出す最大件数 */
const UPCOMING_COUNT = 3;

export type UpcomingMilestone<S extends RecordStat = MilestoneStat> = {
  stat: S;
  /** 次の節目 */
  target: number;
  /** 今の通算 */
  current: number;
  remaining: number;
};

export type AchievedMilestone<S extends RecordStat = MilestoneStat> = {
  stat: S;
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

/** 画面に出す単位に直す。アウト数のままだと、投球回だけほかの記録の 3 倍に見える */
const toDisplayUnits = (stat: MilestoneStat, amount: number): number =>
  stat === "outs" ? amount / OUTS_PER_INNING : amount;

export const compareByStat = (
  a: UpcomingMilestone,
  b: UpcomingMilestone,
): number => MILESTONE_STATS.indexOf(a.stat) - MILESTONE_STATS.indexOf(b.stat);

/** 残りが少ない順、同じなら記録の並び順に並べる */
const compareByRemaining = (
  a: UpcomingMilestone,
  b: UpcomingMilestone,
): number =>
  toDisplayUnits(a.stat, a.remaining) - toDisplayUnits(b.stat, b.remaining) ||
  compareByStat(a, b);

const isNear = ({ stat, remaining }: UpcomingMilestone): boolean =>
  remaining <= (WIDE_NEAR_REMAINING[stat] ?? NEAR_REMAINING);

export const isReach = ({ stat, remaining }: UpcomingMilestone): boolean =>
  toDisplayUnits(stat, remaining) <= REACH_REMAINING;

export const isGrandMilestone = ({
  stat,
  target,
}: AchievedMilestone): boolean => target % GRAND_RULES[stat].interval === 0;

/** すべての記録の次の節目を、rules の並び順で返す */
export const findNextMilestones = <S extends RecordStat>(
  rules: MilestoneRules<S>,
  totals: Record<S, number>,
): UpcomingMilestone<S>[] =>
  getStats(rules).map((stat) => {
    const current = totals[stat];
    const target = getNextMilestone(rules[stat], current);

    return { stat, target, current, remaining: target - current };
  });

/**
 * 選手の次の節目を、残りが少ない順に返す。
 * まだ 0 の記録は、できていないことが目立つため対象にしない。
 */
export const findStartedMilestones = (
  rules: MilestoneRules<MilestoneStat>,
  totals: RecordTotals,
): UpcomingMilestone[] =>
  findNextMilestones(rules, totals)
    .filter(({ current }) => current > 0)
    .sort(compareByRemaining);

/** 選手の、あと少しで届く節目をすべて、残りが少ない順に返す */
export const findNearMilestones = (
  rules: MilestoneRules<MilestoneStat>,
  totals: RecordTotals,
): UpcomingMilestone[] => findStartedMilestones(rules, totals).filter(isNear);

/**
 * 通算が before から after に増えたときに届いた節目を返す。
 * 1 つの記録で複数の節目を越えたときは、最も大きい節目だけにする。
 */
export const findAchievedMilestones = <S extends RecordStat>(
  rules: MilestoneRules<S>,
  before: Record<S, number>,
  after: Record<S, number>,
): AchievedMilestone<S>[] =>
  getStats(rules).flatMap((stat) => {
    const target = getReachedMilestone(rules[stat], after[stat]);

    return target > getReachedMilestone(rules[stat], before[stat])
      ? [{ stat, target }]
      : [];
  });

/**
 * 選手ページとトップに出す次の節目。あと少しの節目を、残りが少ない順に返す。
 * あと少しの記録が無ければ、最も近い 1 件を返す。
 */
export const getUpcomingMilestones = (
  totals: RecordTotals,
): UpcomingMilestone[] => {
  const started = findStartedMilestones(MEMBER_PAGE_RULES, totals);
  const near = started.filter(isNear).slice(0, UPCOMING_COUNT);

  return near.length > 0 ? near : started.slice(0, 1);
};

export const getAchievedMilestones = (
  before: RecordTotals,
  after: RecordTotals,
): AchievedMilestone[] =>
  findAchievedMilestones(MEMBER_PAGE_RULES, before, after);
