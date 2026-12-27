import { toPredictionShare } from "@/app/_features/predictions/utils/prediction-share";

type Input = Parameters<typeof toPredictionShare>[0];

const prediction = (game: { event: { date: Date; status: string } } | null) =>
  ({
    opponent: { name: "相手" },
    game,
    winProbability: 0.488,
    drawProbability: 0.072,
    teamRuns: 6.59,
    opponentRuns: 6.15,
    keyPoints: [
      { title: "A", body: "" },
      { title: "B", body: "" },
      { title: "C", body: "" },
    ],
  }) as unknown as Input;

describe("toPredictionShare", () => {
  it("試合の日付・勝率・予想スコア・攻略ポイントを入れる", () => {
    const date = new Date("2026-12-30T13:00:00+09:00");
    expect(
      toPredictionShare(prediction({ event: { date, status: "scheduled" } })),
    ).toEqual({
      title: "12.30 vs 相手 試合予想",
      description:
        "勝ち 49%・引き分け 7%・負け 44%、予想スコア 7-6。攻略ポイント: A、B、C",
    });
  });

  it("中止になった試合は、タイトルで分かるようにする", () => {
    const date = new Date("2026-12-30T13:00:00+09:00");
    expect(
      toPredictionShare(prediction({ event: { date, status: "canceled" } }))
        .title,
    ).toBe("12.30 vs 相手 試合予想（中止）");
  });

  it("予定のない相手との予想は、模擬戦とする", () => {
    expect(toPredictionShare(prediction(null)).title).toBe("vs 相手 模擬戦");
  });
});
