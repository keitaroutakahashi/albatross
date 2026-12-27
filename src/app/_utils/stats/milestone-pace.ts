import {
  compareByStat,
  findNearMilestones,
  findStartedMilestones,
  GRAND_RULES,
  isGrandMilestone,
  isReach,
  type MilestoneStat,
  RECORDS_PAGE_RULES,
  type RecordTotals,
  type UpcomingMilestone,
} from "@/app/_utils/stats/milestones";

/** 今のペースでの見込みを四捨五入して、この試合数以内なら「もうすぐ」とみなす */
const SOON_GAMES = 6;

/** 残りが、大記録の間隔のこの割合以内なら「あと少し」とみなす（50 安打なら 10 本以内） */
const CLOSE_GRAND_RATIO = 0.2;

type Player<M> = { member: M; totals: RecordTotals };

export type SoonPlayer<M> = {
  member: M;
  /** 早く届きそうな順 */
  milestones: UpcomingMilestone[];
};

export type GrandChallenger<M> = { member: M; milestone: UpcomingMilestone };

export type GrandChallenge<M> = {
  stat: MilestoneStat;
  /** 残りが最も少ない選手。並んだら全員。48 本と 98 本のように、目標が違うこともある */
  players: GrandChallenger<M>[];
};

type Estimated = {
  milestone: UpcomingMilestone;
  /** 今のペースで届くまでの試合数。並べるときに比べるため、丸めずに持つ */
  estimate: number;
};

/** 出場しても打席や登板が無かった試合も、ペースに含める */
const estimateGames = (
  milestone: UpcomingMilestone,
  { games }: RecordTotals,
): Estimated => ({
  milestone,
  estimate: (milestone.remaining * games) / milestone.current,
});

const compareByEstimate = (a: Estimated, b: Estimated): number =>
  a.estimate - b.estimate || compareByStat(a.milestone, b.milestone);

const isSoon = ({ milestone, estimate }: Estimated): boolean =>
  isReach(milestone) || Math.round(estimate) <= SOON_GAMES;

/**
 * ペースだけで決めると、初めての試合で 7 回を投げた選手が、
 * 残り 43 回でも 50 投球回に近いとみなされるため、残りの量も条件にする
 */
const isCloseGrand = (estimated: Estimated): boolean => {
  const { stat, remaining } = estimated.milestone;

  return (
    remaining <= GRAND_RULES[stat].interval * CLOSE_GRAND_RATIO &&
    isSoon(estimated)
  );
};

/**
 * もうすぐ届く節目を、早く届きそうな順に返す。リーチがあれば、リーチだけにする。
 * もうすぐ届く大記録は、groupGrandChallenges が close に入れるため除く。
 */
const findSoonMilestones = (totals: RecordTotals): Estimated[] => {
  const soon = findNearMilestones(RECORDS_PAGE_RULES, totals)
    .map((milestone) => estimateGames(milestone, totals))
    .filter(isSoon)
    .filter((e) => !(isGrandMilestone(e.milestone) && isCloseGrand(e)))
    .sort(compareByEstimate);
  const reaches = soon.filter(({ milestone }) => isReach(milestone));

  return reaches.length > 0 ? reaches : soon;
};

/**
 * もうすぐ節目に届く選手を、リーチがある選手（reach）と、それ以外（soon）に分ける。
 * どちらも、先頭の節目に早く届きそうな順、同じなら記録の順、渡した順に並べる。
 */
export const groupSoonPlayers = <M>(
  players: Player<M>[],
): { reach: SoonPlayer<M>[]; soon: SoonPlayer<M>[] } => {
  const sorted = players
    .map(({ member, totals }) => ({
      member,
      milestones: findSoonMilestones(totals),
    }))
    .filter(({ milestones }) => milestones.length > 0)
    .sort((a, b) => compareByEstimate(a.milestones[0], b.milestones[0]))
    .map(({ member, milestones }) => ({
      member,
      milestones: milestones.map((e) => e.milestone),
    }));

  return {
    reach: sorted.filter(({ milestones }) => isReach(milestones[0])),
    soon: sorted.filter(({ milestones }) => !isReach(milestones[0])),
  };
};

/**
 * 次の大記録を目指す選手を、もうすぐ届く選手（close）と、記録ごとに残りが最も少ない選手（challengers）に分ける。
 * close に入った選手は challengers から除き、次に近い選手は繰り上げない。
 * どちらも、早く届きそうな順、同じなら記録の順、渡した順に並べる。
 */
export const groupGrandChallenges = <M>(
  players: Player<M>[],
): { close: GrandChallenger<M>[]; challengers: GrandChallenge<M>[] } => {
  const candidates = players
    .flatMap(({ member, totals }) =>
      findStartedMilestones(GRAND_RULES, totals).map((milestone) => ({
        member,
        ...estimateGames(milestone, totals),
      })),
    )
    .sort(compareByEstimate);

  const toChallenger = ({
    member,
    milestone,
  }: (typeof candidates)[number]) => ({
    member,
    milestone,
  });

  return {
    close: candidates.filter(isCloseGrand).map(toChallenger),
    challengers: [...Map.groupBy(candidates, (c) => c.milestone.stat)]
      .map(([stat, entries]) => {
        const fewest = Math.min(...entries.map((e) => e.milestone.remaining));

        return {
          stat,
          closest: entries.filter(
            (e) => e.milestone.remaining === fewest && !isCloseGrand(e),
          ),
        };
      })
      .filter(({ closest }) => closest.length > 0)
      .sort((a, b) => compareByEstimate(a.closest[0], b.closest[0]))
      .map(({ stat, closest }) => ({
        stat,
        players: closest.map(toChallenger),
      })),
  };
};
