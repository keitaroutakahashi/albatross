/** 節目の対象になる通算記録 */
export type RecordTotals = {
  hits: number;
  homeRuns: number;
  rbi: number;
  stolenBases: number;
  /** 奪三振（投手） */
  strikeouts: number;
  /** 出場試合 */
  games: number;
};

export type MilestoneStat = keyof RecordTotals;

/** 残りが同じときに優先する順 */
const MILESTONE_STATS: MilestoneStat[] = [
  "hits",
  "homeRuns",
  "rbi",
  "stolenBases",
  "strikeouts",
  "games",
];

/** 初安打のように、最初の 1 回も節目として扱う記録 */
const FIRST_RECORD_STATS: MilestoneStat[] = [
  "hits",
  "homeRuns",
  "rbi",
  "stolenBases",
  "strikeouts",
];

/** 最初の節目。以降は MILESTONE_INTERVAL ごと */
const FIRST_MILESTONE = 5;
const MILESTONE_INTERVAL = 10;

/** 残りがこの数以内なら「あと少し」とみなす */
const NEAR_REMAINING = 2;
/** 奪三振は 1 試合に複数取れるため、ほかの記録より広く取る */
const NEAR_REMAINING_STRIKEOUTS = 3;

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

const getNextMilestone = (value: number): number =>
  value < FIRST_MILESTONE
    ? FIRST_MILESTONE
    : (Math.floor(value / MILESTONE_INTERVAL) + 1) * MILESTONE_INTERVAL;

/** value までに届いた最も大きい節目。まだ無ければ 0 */
const getReachedMilestone = (stat: MilestoneStat, value: number): number => {
  if (value >= MILESTONE_INTERVAL) {
    return Math.floor(value / MILESTONE_INTERVAL) * MILESTONE_INTERVAL;
  }
  if (value >= FIRST_MILESTONE) return FIRST_MILESTONE;

  return value >= 1 && FIRST_RECORD_STATS.includes(stat) ? 1 : 0;
};

const isNear = ({ stat, remaining }: UpcomingMilestone): boolean =>
  remaining <=
  (stat === "strikeouts" ? NEAR_REMAINING_STRIKEOUTS : NEAR_REMAINING);

/**
 * 通算の節目まであと少しの記録を、残りが少ない順に返す。
 * あと少しの記録が無ければ、最も近い 1 件を返す。
 * まだ 0 の記録は、できていないことが目立つため対象にしない。
 */
export const getUpcomingMilestones = (
  totals: RecordTotals,
): UpcomingMilestone[] => {
  const upcoming = MILESTONE_STATS.filter((stat) => totals[stat] > 0)
    .map((stat) => {
      const current = totals[stat];
      const target = getNextMilestone(current);

      return { stat, target, current, remaining: target - current };
    })
    // sort は安定なので、残りが同じなら MILESTONE_STATS の順のまま残る
    .sort((a, b) => a.remaining - b.remaining);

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
    const target = getReachedMilestone(stat, after[stat]);

    return target > getReachedMilestone(stat, before[stat])
      ? [{ stat, target }]
      : [];
  });
