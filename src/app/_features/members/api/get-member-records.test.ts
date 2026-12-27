import { getMemberRecords } from "@/app/_features/members/api/get-member-records";
import type { AtBatResult, GameResult } from "@/generated/prisma/enums";
import prisma from "@/lib/prisma";

vi.mock("@/lib/prisma", () => ({
  default: { gameMember: { findMany: vi.fn() } },
}));

type Input = {
  results?: AtBatResult[];
  rbi?: number;
  stolenBases?: number;
  strikeouts?: number;
  inningsPitched?: number;
  partialOuts?: number | null;
  isResponsible?: boolean;
  gameResult?: GameResult;
};

const appearance = (
  {
    results = [],
    rbi = 0,
    stolenBases = 0,
    strikeouts,
    inningsPitched = 0,
    partialOuts = null,
    isResponsible = false,
    gameResult = "win",
  }: Input,
  index: number,
) => ({
  stolenBases,
  plateAppearances: results.map((result, i) => ({
    result,
    rbi: i === 0 ? rbi : 0,
    isScoringPosition: false,
  })),
  pitchingResult:
    strikeouts === undefined
      ? null
      : { strikeouts, inningsPitched, partialOuts, isResponsible },
  game: {
    eventId: index + 1,
    result: gameResult,
    opponent: { name: `相手${index + 1}` },
    event: { date: new Date(`2026-04-0${index + 1}T04:00:00Z`) },
  },
});

const mockAppearances = (inputs: Input[]) =>
  vi
    .mocked(prisma.gameMember.findMany)
    .mockResolvedValue(inputs.map(appearance) as never);

describe("getMemberRecords", () => {
  it("在籍中の正規メンバーの、終了した公式戦だけを年度で絞らずに集計する", async () => {
    mockAppearances([]);

    await getMemberRecords(3);

    expect(prisma.gameMember.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: {
          memberId: 3,
          member: { category: "regular", isActive: true },
          game: { gameType: "official", event: { status: "completed" } },
        },
      }),
    );
  });

  it("同じ日の試合は、試合番号の順に数える", async () => {
    mockAppearances([]);

    await getMemberRecords(3);

    expect(prisma.gameMember.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        orderBy: [
          { game: { event: { date: "asc" } } },
          { game: { gameNumber: "asc" } },
        ],
      }),
    );
  });

  it("出場が無ければ、出すものは何もない", async () => {
    mockAppearances([]);

    expect(await getMemberRecords(3)).toEqual({
      achievement: null,
      streaks: [],
      upcoming: [],
    });
  });

  it("最後の試合で届いた節目を、その試合の情報と一緒に返す", async () => {
    mockAppearances([
      { results: ["single", "single", "double"], rbi: 2 },
      { results: ["homeRun", "single"], rbi: 2, stolenBases: 1 },
    ]);

    const { achievement } = await getMemberRecords(3);

    expect(achievement).toEqual({
      milestones: [
        { stat: "hits", target: 5 },
        { stat: "homeRuns", target: 1 },
        { stat: "stolenBases", target: 1 },
      ],
      eventId: 2,
      date: "2026.04.02",
      opponentName: "相手2",
    });
  });

  it("節目に届いたあと、次の試合に出場したら達成は出さない", async () => {
    mockAppearances([
      { results: ["single", "single", "single", "single", "single"] },
      { results: ["strikeout"] },
    ]);

    expect((await getMemberRecords(3)).achievement).toBeNull();
  });

  it("連続記録と、通算の次の節目を返す", async () => {
    mockAppearances([
      { results: ["walk", "strikeout"], strikeouts: 4 },
      { results: ["single", "single"], strikeouts: 3 },
      { results: ["single", "groundOut"] },
    ]);

    const { streaks, upcoming } = await getMemberRecords(3);

    expect(streaks).toEqual([
      { type: "hit", games: 2 },
      { type: "onBase", games: 3 },
    ]);
    expect(upcoming).toEqual([
      { stat: "hits", current: 3, target: 5, remaining: 2 },
      { stat: "games", current: 3, target: 5, remaining: 2 },
      { stat: "strikeouts", current: 7, target: 10, remaining: 3 },
    ]);
  });

  it("二塁打・勝利・投球回の節目も返す", async () => {
    mockAppearances([
      { strikeouts: 0, inningsPitched: 4, partialOuts: 1 },
      {
        results: ["double"],
        strikeouts: 0,
        inningsPitched: 2,
        isResponsible: true,
      },
    ]);

    const { achievement } = await getMemberRecords(3);

    expect(achievement?.milestones).toEqual([
      { stat: "hits", target: 1 },
      { stat: "doubles", target: 1 },
      { stat: "wins", target: 1 },
      // 4 回 1/3 + 2 回 = 6 回 1/3 で、5 回（15 アウト）に届く
      { stat: "outs", target: 15 },
    ]);
  });
});
