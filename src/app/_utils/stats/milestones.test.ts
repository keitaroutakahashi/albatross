import {
  getAchievedMilestones,
  getUpcomingMilestones,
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

  it("残りが少ない順に並べ、同じなら安打・本塁打・打点・盗塁・奪三振・出場試合の順にする", () => {
    const result = getUpcomingMilestones(
      totals({ games: 19, rbi: 18, stolenBases: 9 }),
    );

    expect(result.map((m) => m.stat)).toEqual(["stolenBases", "games", "rbi"]);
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

  it("初めての記録は節目 1 として返す。初出場は含めない", () => {
    expect(
      getAchievedMilestones(totals(), totals({ hits: 2, games: 1 })),
    ).toEqual([{ stat: "hits", target: 1 }]);
  });
});
