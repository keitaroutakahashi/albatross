import {
  calculateOutcome,
  estimateStrength,
  PREDICTION_FORMULA_VERSION,
  predictRuns,
  type SeasonGame,
  toOutcomePercents,
} from "@/app/_utils/stats/prediction";

const games = (
  season: number,
  count: number,
  runsFor: number,
  runsAgainst: number,
): SeasonGame[] =>
  Array.from({ length: count }, () => ({ season, runsFor, runsAgainst }));

describe("estimateStrength", () => {
  it("試合がなければリーグ平均とみなす", () => {
    expect(estimateStrength([], 2026)).toEqual({
      runsFor: 5.1,
      runsAgainst: 5.1,
    });
  });

  it("リーグ平均の 5 試合分を足して平均に寄せる", () => {
    const strength = estimateStrength(games(2026, 5, 10.1, 0.1), 2026);
    expect(strength.runsFor).toBeCloseTo(7.6);
    expect(strength.runsAgainst).toBeCloseTo(2.6);
  });

  it("前年は 1/2、2 年前は 1/4 の重みで見る", () => {
    const expected = estimateStrength(games(2026, 5, 10, 2), 2026);
    for (const strength of [
      estimateStrength(games(2025, 10, 10, 2), 2026),
      estimateStrength(games(2024, 20, 10, 2), 2026),
    ]) {
      expect(strength.runsFor).toBeCloseTo(expected.runsFor);
      expect(strength.runsAgainst).toBeCloseTo(expected.runsAgainst);
    }
  });

  it("3 年より前と、対象の年より後の試合は使わない", () => {
    expect(
      estimateStrength(
        [...games(2023, 9, 20, 0), ...games(2027, 9, 20, 0)],
        2026,
      ),
    ).toEqual({ runsFor: 5.1, runsAgainst: 5.1 });
  });
});

describe("predictRuns", () => {
  it("自チームの得点力と相手の失点の多さを足し合わせる", () => {
    const runs = predictRuns(
      games(2026, 5, 7.1, 5.1),
      games(2026, 5, 5.1, 9.1),
      2026,
    );
    // 自チーム: 6.1 + 7.1 - 5.1、相手: 5.1 + 5.1 - 5.1
    expect(runs.team).toBeCloseTo(8.1);
    expect(runs.opponent).toBeCloseTo(5.1);
  });

  it("予想得点は 0 以下にならない", () => {
    const runs = predictRuns(
      games(2026, 100, 0, 5),
      games(2026, 100, 5, 0),
      2026,
    );
    expect(runs.team).toBe(0.5);
  });
});

describe("calculateOutcome", () => {
  it("確率の合計は 1 になり、互角なら勝ちと負けが等しい", () => {
    const { win, draw, lose } = calculateOutcome({ team: 5, opponent: 5 });
    expect(win + draw + lose).toBeCloseTo(1);
    expect(win).toBeCloseTo(lose);
    expect(draw).toBeGreaterThan(0.05);
    expect(draw).toBeLessThan(0.12);
  });

  it("予想得点の多い方が勝ちやすく、入れ替えると勝ちと負けが入れ替わる", () => {
    const strong = calculateOutcome({ team: 8, opponent: 4 });
    const weak = calculateOutcome({ team: 4, opponent: 8 });
    expect(strong.win).toBeGreaterThan(0.7);
    expect(weak.lose).toBeCloseTo(strong.win);
    expect(weak.teamRange).toEqual(strong.opponentRange);
  });

  it("得点の幅は予想得点を含む", () => {
    const { teamRange } = calculateOutcome({ team: 6.6, opponent: 6.2 });
    expect(teamRange[0]).toBeLessThan(6.6);
    expect(teamRange[1]).toBeGreaterThan(6.6);
  });
});

describe("計算式の版", () => {
  it("同じ版なら同じ予想になる（落ちたら PREDICTION_FORMULA_VERSION も変える）", () => {
    const runs = predictRuns(
      [...games(2026, 10, 5, 6), ...games(2025, 10, 4, 7)],
      [...games(2026, 8, 7, 4), ...games(2024, 10, 3, 9)],
      2026,
    );
    const { win, draw } = calculateOutcome(runs);
    expect({
      version: PREDICTION_FORMULA_VERSION,
      runs: [runs.team.toFixed(3), runs.opponent.toFixed(3)],
      win: win.toFixed(4),
      draw: draw.toFixed(4),
    }).toEqual({
      version: "2026-12",
      runs: ["4.836", "6.667"],
      win: "0.3422",
      draw: "0.0774",
    });
  });
});

describe("toOutcomePercents", () => {
  it("別々に丸めると 100 にならない確率でも、合計を 100 にする", () => {
    // 49.6 / 7.6 / 42.8 は、別々に丸めると 50 + 8 + 43 = 101
    expect(toOutcomePercents({ win: 0.496, draw: 0.076 })).toEqual({
      win: 50,
      draw: 8,
      lose: 42,
    });
  });
});
