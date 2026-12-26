import {
  getAchievedMilestones,
  getUpcomingMilestones,
  type MilestoneStat,
  type RecordTotals,
} from "@/app/_utils/stats/milestones";

const totals = (values: Partial<RecordTotals> = {}): RecordTotals => ({
  hits: 0,
  homeRuns: 0,
  rbi: 0,
  stolenBases: 0,
  strikeouts: 0,
  games: 0,
  ...values,
});

describe("getUpcomingMilestones", () => {
  it.each([
    { current: 3, target: 5 },
    { current: 4, target: 5 },
    { current: 8, target: 10 },
    { current: 19, target: 20 },
    { current: 98, target: 100 },
  ])(
    "通算 $current 安打なら、$target 安打までの残りを出す",
    ({ current, target }) => {
      expect(getUpcomingMilestones(totals({ hits: current }))).toEqual([
        { stat: "hits", current, target, remaining: target - current },
      ]);
    },
  );

  it("節目に届いた直後は、その次の節目を目標にする", () => {
    expect(getUpcomingMilestones(totals({ hits: 5 }))[0].target).toBe(10);
    expect(getUpcomingMilestones(totals({ hits: 10 }))[0].target).toBe(20);
  });

  it("残りが少ない順に並べる", () => {
    const result = getUpcomingMilestones(
      totals({ games: 19, rbi: 18, stolenBases: 9 }),
    );

    expect(result.map((m) => m.stat)).toEqual(["stolenBases", "games", "rbi"]);
  });

  it.each<[MilestoneStat, MilestoneStat]>([
    ["hits", "homeRuns"],
    ["homeRuns", "rbi"],
    ["rbi", "stolenBases"],
    ["stolenBases", "strikeouts"],
    ["strikeouts", "games"],
  ])("残りが同じなら、%s を %s より先にする", (first, second) => {
    const result = getUpcomingMilestones(totals({ [second]: 9, [first]: 9 }));

    expect(result.map((m) => m.stat)).toEqual([first, second]);
  });

  it("3 件までにする", () => {
    const result = getUpcomingMilestones(
      totals({ hits: 9, rbi: 9, stolenBases: 9, games: 9 }),
    );

    expect(result.map((m) => m.stat)).toEqual(["hits", "rbi", "stolenBases"]);
  });

  it("奪三振だけは、残り 3 でもあと少しとして出す", () => {
    const result = getUpcomingMilestones(
      totals({ strikeouts: 27, hits: 27, games: 19 }),
    );

    expect(result.map((m) => m.stat)).toEqual(["games", "strikeouts"]);
  });

  it("奪三振も、残り 4 ならあと少しに含めない", () => {
    const result = getUpcomingMilestones(totals({ strikeouts: 26, hits: 8 }));

    expect(result.map((m) => m.stat)).toEqual(["hits"]);
  });

  it("あと少しの記録が無ければ、最も近い 1 件を出す", () => {
    const result = getUpcomingMilestones(
      totals({ hits: 10, rbi: 7, stolenBases: 6, games: 17 }),
    );

    expect(result).toEqual([
      { stat: "rbi", current: 7, target: 10, remaining: 3 },
    ]);
  });

  it("まだ 0 の記録は、最も近くても出さない", () => {
    const result = getUpcomingMilestones(totals({ hits: 10, games: 20 }));

    expect(result.map((m) => m.stat)).toEqual(["hits"]);
  });

  it("出場していなければ何も出さない", () => {
    expect(getUpcomingMilestones(totals())).toEqual([]);
  });
});

describe("getAchievedMilestones", () => {
  it("増えた分で届いた節目を返す", () => {
    expect(
      getAchievedMilestones(
        totals({ hits: 9, rbi: 3, games: 9 }),
        totals({ hits: 11, rbi: 4, games: 10 }),
      ),
    ).toEqual([
      { stat: "hits", target: 10 },
      { stat: "games", target: 10 },
    ]);
  });

  it("前から届いていた節目は返さない", () => {
    expect(
      getAchievedMilestones(totals({ hits: 10 }), totals({ hits: 12 })),
    ).toEqual([]);
  });

  it("1 試合で複数の節目を越えたら、最も大きい節目だけを返す", () => {
    expect(
      getAchievedMilestones(
        totals({ strikeouts: 4 }),
        totals({ strikeouts: 11 }),
      ),
    ).toEqual([{ stat: "strikeouts", target: 10 }]);
  });

  it.each<MilestoneStat>([
    "hits",
    "homeRuns",
    "rbi",
    "stolenBases",
    "strikeouts",
  ])("初めての %s は、節目 1 として返す", (stat) => {
    expect(getAchievedMilestones(totals(), totals({ [stat]: 2 }))).toEqual([
      { stat, target: 1 },
    ]);
  });

  it("初出場は節目に含めない", () => {
    expect(getAchievedMilestones(totals(), totals({ games: 1 }))).toEqual([]);
  });
});
