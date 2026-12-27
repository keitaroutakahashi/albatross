import {
  findAchievedMilestones,
  findNearMilestones,
  findNextMilestones,
  GRAND_RULES,
  getAchievedMilestones,
  getUpcomingMilestones,
  isGrandMilestone,
  type MilestoneStat,
  RECORDS_PAGE_RULES,
  type RecordTotals,
  TEAM_RULES,
  type TeamMilestoneStat,
} from "@/app/_utils/stats/milestones";

const totals = (values: Partial<RecordTotals> = {}): RecordTotals => ({
  hits: 0,
  doubles: 0,
  homeRuns: 0,
  rbi: 0,
  stolenBases: 0,
  wins: 0,
  strikeouts: 0,
  outs: 0,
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

  it.each<[MilestoneStat, MilestoneStat]>([
    ["hits", "doubles"],
    ["doubles", "homeRuns"],
    ["stolenBases", "wins"],
    ["wins", "strikeouts"],
  ])(
    "残りが同じなら、%s を %s より先にする（二塁打・勝利）",
    (first, second) => {
      const result = getUpcomingMilestones(totals({ [second]: 9, [first]: 9 }));

      expect(result.map((m) => m.stat)).toEqual([first, second]);
    },
  );

  it("残りが同じなら、投球回は奪三振のあと、試合出場の前にする", () => {
    // 27 アウト = 9 回なので、10 回まで残り 1 回
    const result = getUpcomingMilestones(
      totals({ games: 9, outs: 27, strikeouts: 9 }),
    );

    expect(result.map((m) => m.stat)).toEqual(["strikeouts", "outs", "games"]);
  });

  it("投球回の残りは、アウト数ではなくイニング数でほかの記録と比べる", () => {
    // 26 アウトなら、10 回まで残り 1 回 1/3
    const result = getUpcomingMilestones(
      totals({ hits: 8, outs: 26, games: 9 }),
    );

    expect(result).toEqual([
      { stat: "games", current: 9, target: 10, remaining: 1 },
      { stat: "outs", current: 26, target: 30, remaining: 4 },
      { stat: "hits", current: 8, target: 10, remaining: 2 },
    ]);
  });

  it.each([
    { outs: 1, target: 15 },
    { outs: 14, target: 15 },
    { outs: 15, target: 30 },
    { outs: 29, target: 30 },
    { outs: 30, target: 60 },
  ])(
    "$outs アウトの次の節目は $target アウト（5 回、以降は 10 回ごと）",
    ({ outs, target }) => {
      expect(getUpcomingMilestones(totals({ outs }))).toEqual([
        { stat: "outs", current: outs, target, remaining: target - outs },
      ]);
    },
  );

  it("投球回は、残り 3 回までをあと少しとして出す", () => {
    // 21 アウトなら残り 3 回、20 アウトなら残り 3 回 1/3
    const near = getUpcomingMilestones(totals({ outs: 21, hits: 8 }));
    const far = getUpcomingMilestones(totals({ outs: 20, hits: 8 }));

    expect(near.map((m) => m.stat)).toEqual(["hits", "outs"]);
    expect(far.map((m) => m.stat)).toEqual(["hits"]);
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

  it.each<MilestoneStat>(["doubles", "wins"])(
    "初めての %s も、節目 1 として返す",
    (stat) => {
      expect(getAchievedMilestones(totals(), totals({ [stat]: 1 }))).toEqual([
        { stat, target: 1 },
      ]);
    },
  );

  it.each([
    { before: 0, after: 14, target: null },
    { before: 14, after: 15, target: 15 },
    { before: 15, after: 29, target: null },
    { before: 29, after: 30, target: 30 },
  ])(
    "投球回が $before アウトから $after アウトになったとき、届いた節目は $target",
    ({ before, after, target }) => {
      expect(
        getAchievedMilestones(
          totals({ outs: before }),
          totals({ outs: after }),
        ),
      ).toEqual(target === null ? [] : [{ stat: "outs", target }]);
    },
  );

  it("初出場は節目に含めない", () => {
    expect(getAchievedMilestones(totals(), totals({ games: 1 }))).toEqual([]);
  });
});

describe("記録ページの選手の節目", () => {
  const getAchieved = (stat: MilestoneStat, before: number, after: number) =>
    findAchievedMilestones(
      RECORDS_PAGE_RULES,
      totals({ [stat]: before }),
      totals({ [stat]: after }),
    ).map((m) => m.target);

  it.each<MilestoneStat>(["hits", "rbi", "stolenBases", "strikeouts", "games"])(
    "%s は 10 ごと。初めての記録と 5 は節目にしない",
    (stat) => {
      expect(getAchieved(stat, 0, 9)).toEqual([]);
      expect(getAchieved(stat, 9, 10)).toEqual([10]);
      expect(getAchieved(stat, 10, 19)).toEqual([]);
      expect(getAchieved(stat, 19, 20)).toEqual([20]);
    },
  );

  it.each<MilestoneStat>(["doubles", "homeRuns", "wins"])(
    "%s は 5 ごと。初めての記録は節目にしない",
    (stat) => {
      expect(getAchieved(stat, 0, 4)).toEqual([]);
      expect(getAchieved(stat, 4, 5)).toEqual([5]);
      expect(getAchieved(stat, 5, 9)).toEqual([]);
      expect(getAchieved(stat, 14, 15)).toEqual([15]);
    },
  );

  it("投球回は 10 回（30 アウト）ごと。29 アウトではまだ届かない", () => {
    expect(getAchieved("outs", 0, 29)).toEqual([]);
    expect(getAchieved("outs", 29, 30)).toEqual([30]);
    expect(getAchieved("outs", 30, 59)).toEqual([]);
    expect(getAchieved("outs", 59, 61)).toEqual([60]);
  });

  it("同時に届いた節目は、決まった記録の順に返す", () => {
    const all: RecordTotals = {
      games: 10,
      outs: 30,
      strikeouts: 10,
      wins: 5,
      stolenBases: 10,
      rbi: 10,
      homeRuns: 5,
      doubles: 5,
      hits: 10,
    };

    expect(
      findAchievedMilestones(RECORDS_PAGE_RULES, totals(), all).map(
        (m) => m.stat,
      ),
    ).toEqual([
      "hits",
      "doubles",
      "homeRuns",
      "rbi",
      "stolenBases",
      "wins",
      "strikeouts",
      "outs",
      "games",
    ]);
  });

  it("あと少しの節目を、件数を絞らずに、残りが少ない順に返す", () => {
    const result = findNearMilestones(
      RECORDS_PAGE_RULES,
      totals({
        hits: 8,
        doubles: 4,
        rbi: 19,
        stolenBases: 7,
        strikeouts: 7,
        // 26 アウトなら、10 回まで残り 1 回 1/3
        outs: 26,
      }),
    );

    expect(result).toEqual([
      { stat: "doubles", current: 4, target: 5, remaining: 1 },
      { stat: "rbi", current: 19, target: 20, remaining: 1 },
      { stat: "outs", current: 26, target: 30, remaining: 4 },
      { stat: "hits", current: 8, target: 10, remaining: 2 },
      { stat: "strikeouts", current: 7, target: 10, remaining: 3 },
    ]);
  });

  it("投球回は、残り 3 回までをあと少しとする", () => {
    const getNear = (outs: number) =>
      findNearMilestones(RECORDS_PAGE_RULES, totals({ outs })).map(
        (m) => m.remaining,
      );

    expect(getNear(20)).toEqual([]);
    expect(getNear(21)).toEqual([9]);
  });

  it("あと少しの節目が無ければ、最も近いものも返さない", () => {
    expect(
      findNearMilestones(RECORDS_PAGE_RULES, totals({ hits: 7, games: 11 })),
    ).toEqual([]);
  });
});

describe("大記録", () => {
  const getAchieved = (stat: MilestoneStat, before: number, after: number) =>
    findAchievedMilestones(
      GRAND_RULES,
      totals({ [stat]: before }),
      totals({ [stat]: after }),
    ).map((m) => m.target);

  it.each<MilestoneStat>(["hits", "rbi", "stolenBases", "strikeouts", "games"])(
    "%s は 50 ごと",
    (stat) => {
      expect(getAchieved(stat, 0, 49)).toEqual([]);
      expect(getAchieved(stat, 49, 50)).toEqual([50]);
      expect(getAchieved(stat, 50, 99)).toEqual([]);
      expect(getAchieved(stat, 99, 100)).toEqual([100]);
    },
  );

  it.each<MilestoneStat>(["doubles", "homeRuns", "wins"])(
    "%s は 10 ごと",
    (stat) => {
      expect(getAchieved(stat, 0, 9)).toEqual([]);
      expect(getAchieved(stat, 9, 10)).toEqual([10]);
      expect(getAchieved(stat, 10, 19)).toEqual([]);
    },
  );

  it("投球回は 50 回（150 アウト）ごと。149 アウトではまだ届かない", () => {
    expect(getAchieved("outs", 0, 149)).toEqual([]);
    expect(getAchieved("outs", 149, 150)).toEqual([150]);
  });

  it.each<[MilestoneStat, number, boolean]>([
    ["hits", 50, true],
    ["hits", 60, false],
    ["hits", 100, true],
    ["homeRuns", 5, false],
    ["homeRuns", 10, true],
    ["outs", 60, false],
    ["outs", 150, true],
  ])("記録ページの節目 %s の %i は、大記録か: %s", (stat, target, grand) => {
    expect(isGrandMilestone({ stat, target })).toBe(grand);
  });
});

describe("チームの節目", () => {
  it("勝利は 10、安打と得点は 50 ごとに、次の節目を返す", () => {
    expect(
      findNextMilestones(TEAM_RULES, { wins: 9, hits: 50, runs: 149 }),
    ).toEqual([
      { stat: "wins", current: 9, target: 10, remaining: 1 },
      { stat: "hits", current: 50, target: 100, remaining: 50 },
      { stat: "runs", current: 149, target: 150, remaining: 1 },
    ]);
  });

  it("まだ 0 の記録も返す", () => {
    expect(
      findNextMilestones(TEAM_RULES, { wins: 0, hits: 0, runs: 0 }),
    ).toEqual([
      { stat: "wins", current: 0, target: 10, remaining: 10 },
      { stat: "hits", current: 0, target: 50, remaining: 50 },
      { stat: "runs", current: 0, target: 50, remaining: 50 },
    ]);
  });

  it.each<[TeamMilestoneStat, number, number, number[]]>([
    ["wins", 9, 10, [10]],
    ["wins", 0, 9, []],
    ["hits", 49, 50, [50]],
    ["hits", 10, 49, []],
    ["runs", 45, 52, [50]],
    ["runs", 0, 49, []],
  ])(
    "%s が %i から %i になったとき、届いた節目は %j",
    (stat, before, after, targets) => {
      const zero = { wins: 0, hits: 0, runs: 0 };

      expect(
        findAchievedMilestones(
          TEAM_RULES,
          { ...zero, [stat]: before },
          { ...zero, [stat]: after },
        ),
      ).toEqual(targets.map((target) => ({ stat, target })));
    },
  );
});
