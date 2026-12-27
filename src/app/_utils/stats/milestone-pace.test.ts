import {
  groupGrandChallenges,
  groupSoonPlayers,
} from "@/app/_utils/stats/milestone-pace";
import type {
  MilestoneStat,
  RecordTotals,
} from "@/app/_utils/stats/milestones";

const player = (member: string, values: Partial<RecordTotals>) => ({
  member,
  totals: {
    hits: 0,
    doubles: 0,
    homeRuns: 0,
    rbi: 0,
    stolenBases: 0,
    wins: 0,
    strikeouts: 0,
    outs: 0,
    // 11 試合なら、次の 20 試合出場まで遠く、ほかの記録の結果に混ざらない
    games: 11,
    ...values,
  },
});

type Players = ReturnType<typeof player>[];

const getSoon = (...players: Players) => {
  const { reach, soon } = groupSoonPlayers(players);
  const toRows = (group: typeof reach) =>
    group.map(({ member, milestones }) => [
      member,
      ...milestones.map((m) => `${m.stat} ${m.remaining}`),
    ]);

  return { reach: toRows(reach), soon: toRows(soon) };
};

describe("groupSoonPlayers", () => {
  it("残り 1 なら、届くまで何試合かかりそうでもリーチにする", () => {
    // 4 本塁打に 44 試合かかっているので、あと 1 本に 11 試合
    expect(getSoon(player("A", { homeRuns: 4, games: 44 }))).toEqual({
      reach: [["A", "homeRuns 1"]],
      soon: [],
    });
  });

  it("残り 2 で、今のペースだと 17 試合かかる節目は出さない", () => {
    expect(getSoon(player("A", { homeRuns: 3, games: 25 }))).toEqual({
      reach: [],
      soon: [],
    });
  });

  it.each([
    // 2 盗塁に必要な試合数は、2 × 試合数 ÷ 8
    { games: 24, estimate: "6 試合", expected: [["A", "stolenBases 2"]] },
    { games: 25, estimate: "6.25 試合", expected: [["A", "stolenBases 2"]] },
    { games: 26, estimate: "6.5 試合", expected: [] },
    { games: 27, estimate: "6.75 試合", expected: [] },
  ])(
    "残り 2 の節目は、四捨五入して 6 試合以内なら出す（$estimate）",
    ({ games, expected }) => {
      expect(getSoon(player("A", { stolenBases: 8, games })).soon).toEqual(
        expected,
      );
    },
  );

  it("投球回は、残り 3 アウトならリーチ、4 アウトならリーチではない", () => {
    const result = getSoon(
      player("A", { outs: 27, games: 3 }),
      player("B", { outs: 26, games: 3 }),
    );

    expect(result.reach.map(([member]) => member)).toEqual(["A"]);
    expect(result.soon.map(([member]) => member)).toEqual(["B"]);
  });

  it("残りが多い節目は、すぐ届くペースでも出さない", () => {
    expect(getSoon(player("A", { hits: 7, games: 1 }))).toEqual({
      reach: [],
      soon: [],
    });
  });

  it("選手ごとに、早く届きそうな順に並べ、リーチがある選手はリーチだけを返す", () => {
    const result = getSoon(
      player("A", {
        games: 12,
        // 残り 2 本に 1.3 試合
        hits: 18,
        // 残り 1 本に 3 試合
        doubles: 4,
        // 残り 1 打点に 1.3 試合
        rbi: 9,
      }),
      player("B", {
        games: 12,
        // 残り 2 本に 3 試合
        hits: 8,
        // 残り 2 盗塁に 1.3 試合
        stolenBases: 18,
      }),
    );

    expect(result).toEqual({
      reach: [["A", "rbi 1", "doubles 1"]],
      soon: [["B", "stolenBases 2", "hits 2"]],
    });
  });

  it("選手は、先頭の節目の見込みを、丸める前の試合数で比べて並べる", () => {
    const result = getSoon(
      // 1 × 21 ÷ 9 = 2.33 試合
      player("リーチ B", { hits: 9, games: 21 }),
      // 1 × 16 ÷ 9 = 1.78 試合
      player("リーチ A", { hits: 9, games: 16 }),
      // 2 × 12 ÷ 8 = 3 試合
      player("もうすぐ B", { hits: 8, games: 12 }),
      // 2 × 11 ÷ 8 = 2.75 試合
      player("もうすぐ A", { hits: 8, games: 11 }),
    );

    expect(result).toEqual({
      reach: [
        ["リーチ A", "hits 1"],
        ["リーチ B", "hits 1"],
      ],
      soon: [
        ["もうすぐ A", "hits 2"],
        ["もうすぐ B", "hits 2"],
      ],
    });
  });

  it("見込みが同じなら、記録の順、渡した順に並べる", () => {
    const { reach } = getSoon(
      player("A", { rbi: 9 }),
      player("B", { hits: 9 }),
      player("C", { hits: 9 }),
    );

    expect(reach.map(([member]) => member)).toEqual(["B", "C", "A"]);
  });

  it("まだ記録が無い選手は出さない", () => {
    expect(getSoon(player("A", { games: 0 }))).toEqual({ reach: [], soon: [] });
  });

  it("大記録の節目は含めず、ほかの節目だけで分ける", () => {
    const result = getSoon(
      player("リーチが大記録だけ", { homeRuns: 9, stolenBases: 8 }),
      player("ほかにもリーチがある", { homeRuns: 9, hits: 9 }),
      player("大記録しかない", { hits: 48 }),
    );

    expect(result).toEqual({
      reach: [["ほかにもリーチがある", "hits 1"]],
      soon: [["リーチが大記録だけ", "stolenBases 2"]],
    });
  });
});

describe("groupGrandChallenges", () => {
  const toText = ({
    member,
    milestone: { current, target },
  }: ReturnType<typeof groupGrandChallenges<string>>["close"][number]) =>
    `${member} ${current}/${target}`;

  const getClose = (...players: Players) =>
    groupGrandChallenges(players).close.map(
      (challenger) => `${challenger.milestone.stat} ${toText(challenger)}`,
    );

  const getChallengers = (...players: Players) =>
    groupGrandChallenges(players).challengers.map(({ stat, players }) => [
      stat,
      ...players.map(toText),
    ]);

  const getChallenger = (stat: MilestoneStat, ...players: Players) =>
    getChallengers(...players).find(([s]) => s === stat);

  describe("もうすぐ届く大記録", () => {
    it.each([
      // 10 本に必要な試合数は、10 × 試合数 ÷ 40
      { games: 24, estimate: "6 試合", close: true },
      { games: 25, estimate: "6.25 試合", close: true },
      { games: 26, estimate: "6.5 試合", close: false },
      { games: 28, estimate: "7 試合", close: false },
    ])(
      "四捨五入して 6 試合以内なら、いちばん近い選手から移す（$estimate）",
      ({ games, close }) => {
        const no1 = player("A", { hits: 40, games });

        expect(getClose(no1)).toEqual(close ? ["hits A 40/50"] : []);
        expect(getChallenger("hits", no1)).toEqual(
          close ? undefined : ["hits", "A 40/50"],
        );
      },
    );

    it.each<{ values: Partial<RecordTotals>; close: string[] }>([
      { values: { hits: 40, games: 20 }, close: ["hits A 40/50"] },
      { values: { hits: 39, games: 20 }, close: [] },
      { values: { wins: 8, games: 20 }, close: ["wins A 8/10"] },
      { values: { wins: 7, games: 14 }, close: [] },
      // 初めての試合で 7 回を投げた投手。50 投球回まで残り 43 回、見込みは 6.1 試合
      { values: { outs: 21, games: 1 }, close: [] },
    ])(
      "ペースが速くても、残りが間隔の 2 割を超えるなら含めない（$values）",
      ({ values, close }) => {
        expect(getClose(player("A", values))).toEqual(close);
      },
    );

    it("リーチなら、届くまで何試合かかりそうでも含める", () => {
      expect(
        getClose(
          // 残り 1 本に 11 試合
          player("A", { homeRuns: 9, games: 101 }),
          // 残り 1 回（3 アウト）に 7 試合
          player("B", { outs: 147, games: 343 }),
        ),
      ).toEqual(["outs B 147/150", "homeRuns A 9/10"]);
    });

    it("1 人 1 記録ずつ、丸める前の見込み、記録の順、渡した順に並べる", () => {
      expect(
        getClose(
          player("A", { games: 20, rbi: 40, hits: 40 }),
          // 10 × 19 ÷ 40 = 4.75 試合。A の 5 試合と、丸めると並ぶ
          player("B", { games: 19, wins: 5, stolenBases: 40 }),
          player("C", { games: 20, hits: 40 }),
        ),
      ).toEqual([
        "stolenBases B 40/50",
        "hits A 40/50",
        "hits C 40/50",
        "rbi A 40/50",
      ]);
    });
  });

  describe("いちばん近い選手", () => {
    it("次の大記録まで、残りが最も少ない選手を返す", () => {
      expect(
        getChallenger(
          "hits",
          player("A", { hits: 41, games: 100 }),
          player("B", { hits: 93, games: 100 }),
          player("C", { hits: 30, games: 100 }),
        ),
      ).toEqual(["hits", "B 93/100"]);
    });

    it("残りが並んだら、目標が違っても全員を、早く届きそうな順に返す", () => {
      expect(
        getChallenger(
          "hits",
          player("A", { hits: 48, games: 400 }),
          player("B", { hits: 98, games: 400 }),
          player("C", { hits: 47, games: 400 }),
        ),
      ).toEqual(["hits", "B 98/100", "A 48/50"]);
    });

    it("並んだ選手のうち、もうすぐ届く選手だけを除く", () => {
      const players = [
        // 残り 2 本に 12.5 試合
        player("A", { hits: 48, games: 300 }),
        // 残り 2 本に 6.1 試合
        player("B", { hits: 98, games: 300 }),
      ];

      expect(getClose(...players)).toEqual(["hits B 98/100"]);
      expect(getChallenger("hits", ...players)).toEqual(["hits", "A 48/50"]);
    });

    it("最も近い選手がもうすぐ届くなら、次に近い選手を繰り上げず、記録ごと省く", () => {
      const players = [
        player("A", { hits: 45, games: 30 }),
        player("B", { hits: 30, games: 30 }),
      ];

      expect(getClose(...players)).toEqual(["hits A 45/50"]);
      expect(getChallengers(...players)).toEqual([
        ["games", "A 30/50", "B 30/50"],
      ]);
    });

    it("大記録に届いた直後の選手は、残り 0 ではなく、その次の大記録で比べる", () => {
      expect(
        getChallenger(
          "homeRuns",
          player("A", { homeRuns: 10 }),
          player("B", { homeRuns: 1 }),
        ),
      ).toEqual(["homeRuns", "B 1/10"]);
    });

    it("まだ誰も始めていない記録は返さず、始めていない選手も出さない", () => {
      expect(
        getChallengers(
          player("A", { games: 50 }),
          player("B", { wins: 10, games: 50 }),
          player("C", { games: 0 }),
        ),
      ).toEqual([
        ["wins", "B 10/20"],
        ["games", "A 50/100", "B 50/100"],
      ]);
    });

    it("記録は、並んだ選手のうち最も早い見込みの順、同じなら記録の順に並べる", () => {
      const result = getChallengers(
        // 安打: 残り 10 本に 40 試合。二塁打: 残り 5 本に 160 試合
        player("A", { hits: 40, doubles: 5, games: 160 }),
        // 安打: 残り 10 本に 7.5 試合。打点・盗塁: 残り 25 に 30 試合
        player("B", { hits: 40, rbi: 25, stolenBases: 25, games: 30 }),
      );

      expect(result).toEqual([
        ["hits", "B 40/50", "A 40/50"],
        ["games", "B 30/50"],
        ["rbi", "B 25/50"],
        ["stolenBases", "B 25/50"],
        ["doubles", "A 5/10"],
      ]);
    });

    it("投球回は、50 回（150 アウト）を目標にする", () => {
      expect(
        getChallenger("outs", player("A", { outs: 140, games: 140 })),
      ).toEqual(["outs", "A 140/150"]);
    });
  });
});
