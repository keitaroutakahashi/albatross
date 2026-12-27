import {
  type Appearance,
  summarizeRecordTotals,
} from "@/app/_utils/stats/record-totals";
import type { AtBatResult, GameResult } from "@/generated/prisma/enums";

const plateAppearance = (result: AtBatResult, rbi = 0) => ({
  result,
  rbi,
  isScoringPosition: false,
});

const appearance = (values: Partial<Appearance> = {}): Appearance => ({
  stolenBases: 0,
  plateAppearances: [],
  pitchingResult: null,
  game: { result: "win" },
  ...values,
});

const pitched = (
  values: Partial<NonNullable<Appearance["pitchingResult"]>>,
  result: GameResult | null = "win",
): Appearance =>
  appearance({
    pitchingResult: {
      inningsPitched: 0,
      partialOuts: null,
      strikeouts: 0,
      isResponsible: false,
      ...values,
    },
    game: { result },
  });

describe("summarizeRecordTotals", () => {
  it("出場した試合の打撃・盗塁・投球の記録を合計する", () => {
    expect(
      summarizeRecordTotals([
        appearance({
          stolenBases: 2,
          plateAppearances: [
            plateAppearance("single", 1),
            plateAppearance("double", 2),
            plateAppearance("walk"),
          ],
        }),
        {
          ...pitched({ inningsPitched: 5, strikeouts: 6, isResponsible: true }),
          stolenBases: 1,
          plateAppearances: [
            plateAppearance("homeRun", 1),
            plateAppearance("triple"),
            plateAppearance("strikeout"),
          ],
        },
      ]),
    ).toEqual({
      hits: 4,
      doubles: 1,
      homeRuns: 1,
      rbi: 4,
      stolenBases: 3,
      wins: 1,
      strikeouts: 6,
      outs: 15,
      games: 2,
    });
  });

  it("勝利は、責任投手で、試合に勝ったときだけ数える", () => {
    const { wins } = summarizeRecordTotals([
      pitched({ isResponsible: true }, "win"),
      pitched({ isResponsible: false }, "win"),
      pitched({ isResponsible: true }, "lose"),
      pitched({ isResponsible: true }, "draw"),
      pitched({ isResponsible: true }, null),
    ]);

    expect(wins).toBe(1);
  });

  it("投球回は、端数のアウトを切り上げずに足す", () => {
    const { outs } = summarizeRecordTotals([
      pitched({ inningsPitched: 4, partialOuts: 2 }),
      pitched({ inningsPitched: 4, partialOuts: 2 }),
      pitched({ inningsPitched: 0, partialOuts: 1 }),
    ]);

    // 4 回 2/3 + 4 回 2/3 + 1/3 回 = 9 回 2/3
    expect(outs).toBe(29);
  });

  it("出場が無ければ、すべて 0 にする", () => {
    expect(Object.values(summarizeRecordTotals([]))).toEqual(
      Array.from({ length: 9 }, () => 0),
    );
  });
});
