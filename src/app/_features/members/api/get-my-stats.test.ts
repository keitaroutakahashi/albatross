import { getMyStats } from "@/app/_features/members/api/get-my-stats";
import type { AtBatResult } from "@/generated/prisma/enums";
import prisma from "@/lib/prisma";

vi.mock("@/lib/prisma", () => ({
  default: {
    gameMember: { findMany: vi.fn() },
    gameMvp: { findMany: vi.fn() },
  },
}));

const plateAppearances = (results: [AtBatResult, number][]) =>
  results.map(([result, rbi], i) => ({
    result,
    rbi,
    atBatInGame: i + 1,
    isScoringPosition: false,
    direction: null,
  }));

const wonGame = {
  gameId: 11,
  battingOrder: 1,
  position: "pitcher",
  stolenBases: 1,
  plateAppearances: plateAppearances([
    ["single", 1],
    ["homeRun", 2],
    ["strikeout", 0],
    ["walk", 0],
  ]),
  pitchingResult: {
    pitchingOrder: 1,
    inningsPitched: 3,
    partialOuts: 1,
    earnedRuns: 1,
    runs: 2,
    strikeouts: 4,
    walks: 0,
    hitByPitches: 0,
    hitsAllowed: 3,
    homeRunsAllowed: 0,
    pitchCount: null,
    isResponsible: true,
  },
  game: {
    eventId: 1,
    result: "win",
    teamScore: 5,
    opponentScore: 2,
    teamForfeitedRuns: null,
    opponentForfeitedRuns: null,
    ground: null,
    opponent: { name: "相手A" },
    event: { date: new Date("2026-06-06T04:00:00Z") },
  },
};

const lostGame = {
  gameId: 12,
  battingOrder: 1,
  position: "catcher",
  stolenBases: 0,
  plateAppearances: plateAppearances([
    ["groundOut", 0],
    ["strikeout", 0],
    ["sacrificeFly", 1],
  ]),
  pitchingResult: null,
  game: {
    eventId: 2,
    result: "lose",
    teamScore: 3,
    opponentScore: 4,
    teamForfeitedRuns: null,
    opponentForfeitedRuns: 2,
    ground: null,
    opponent: null,
    event: { date: new Date("2026-07-04T04:00:00Z") },
  },
};

/** 直近の試合のクエリだけが件数を絞り、新しい順に並べる。通算の集計は古い順で全件 */
const mockAppearances = (oldestFirst: unknown[]) =>
  vi
    .mocked(prisma.gameMember.findMany)
    .mockImplementation(((args: { take?: number }) =>
      Promise.resolve(
        args.take ? oldestFirst.toReversed() : oldestFirst,
      )) as never);

beforeEach(() => {
  vi.useFakeTimers({ now: new Date("2026-07-10T12:00:00+09:00") });
  vi.mocked(prisma.gameMvp.findMany).mockResolvedValue([]);
});

afterEach(() => {
  vi.useRealTimers();
});

describe("getMyStats", () => {
  it("直近の試合は、終了した公式戦を年度で絞らず、新しい順に 5 件だけ取得する", async () => {
    mockAppearances([]);

    await getMyStats(3);

    expect(prisma.gameMember.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: {
          memberId: 3,
          game: { gameType: "official", event: { status: "completed" } },
        },
        orderBy: [
          { game: { event: { date: "desc" } } },
          { game: { gameNumber: "desc" } },
        ],
        take: 5,
      }),
    );
  });

  it("成績は、今シーズンの終了した公式戦から集計する", async () => {
    mockAppearances([]);

    await getMyStats(3);

    expect(prisma.gameMember.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: {
          memberId: 3,
          game: {
            gameType: "official",
            event: { status: "completed", season: { season: 2026 } },
          },
        },
      }),
    );
  });

  it("今シーズンの成績・直近の試合・記録をまとめて返す", async () => {
    mockAppearances([wonGame, lostGame]);

    expect(await getMyStats(3)).toEqual({
      season: "2026",
      // 5 打数 2 安打
      batting: { average: 0.4, homeRuns: 1, rbi: 4 },
      stolenBases: 1,
      // 自責点 1 × 21 アウト ÷ 10 アウト
      pitching: { era: 2.1, wins: 1, losses: 0, outs: 10, strikeouts: 4 },
      recentGames: [
        {
          eventId: 2,
          date: "2026.07.04",
          opponentName: null,
          result: "lose",
          // 相手の 4 点に、献上点の 2 点を足す
          score: { team: 3, opponent: 6 },
          batting: {
            plateAppearances: 3,
            atBats: 2,
            hits: 0,
            homeRuns: 0,
            rbi: 1,
          },
          stolenBases: 0,
          pitching: null,
        },
        {
          eventId: 1,
          date: "2026.06.06",
          opponentName: "相手A",
          result: "win",
          score: { team: 5, opponent: 2 },
          batting: {
            plateAppearances: 4,
            atBats: 3,
            hits: 2,
            homeRuns: 1,
            rbi: 3,
          },
          stolenBases: 1,
          pitching: expect.objectContaining({
            inningsPitched: 3,
            partialOuts: 1,
            runs: 2,
            strikeouts: 4,
          }),
        },
      ],
      records: {
        achievement: null,
        streaks: [],
        upcoming: [
          { stat: "rbi", target: 5, current: 4, remaining: 1 },
          { stat: "strikeouts", target: 5, current: 4, remaining: 1 },
          // 3 回 1/3 = 10 アウト。5 回まで残り 1 回 2/3
          { stat: "outs", target: 15, current: 10, remaining: 5 },
        ],
      },
    });
  });

  it("今シーズンに登板がなければ、投手成績は null にする", async () => {
    mockAppearances([lostGame]);

    expect((await getMyStats(3)).pitching).toBeNull();
  });

  it("得点が未入力の試合は、スコアを null にする", async () => {
    mockAppearances([
      { ...lostGame, game: { ...lostGame.game, teamScore: null } },
    ]);

    expect((await getMyStats(3)).recentGames[0].score).toBeNull();
  });
});
