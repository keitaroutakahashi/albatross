import {
  getGamePredictionId,
  getHeadToHead,
  getPrediction,
  getPredictions,
} from "@/app/_features/predictions/api/get-predictions";
import prisma from "@/lib/prisma";

vi.mock("@/lib/prisma", () => ({
  default: {
    gamePrediction: { findUnique: vi.fn(), findMany: vi.fn() },
    game: { findMany: vi.fn() },
  },
}));

const mockPrediction = (value: object | null) =>
  vi.mocked(prisma.gamePrediction.findUnique).mockResolvedValue(value as never);

const teamBasis = {
  games: 1,
  wins: 1,
  losses: 0,
  draws: 0,
  runsForAverage: 5,
  runsAgainstAverage: 4,
  battingAverage: 0.3,
  walkRate: 0.1,
  walksAllowedRate: 0.2,
  stolenBasesPerGame: null,
};
const keyPoint = { title: "見出し", body: "本文" };
const keyPlayer = {
  name: "選手",
  role: "batter",
  stats: "成績",
  comment: "説明",
};

/** 対戦相手 6 との試合の、形の正しい予想 */
const prediction = {
  id: 3,
  opponentId: 6,
  game: { opponentId: 6 },
  innings: Array.from({ length: 5 }, () => ({ team: 1, opponent: 0 })),
  keyPoints: [keyPoint, keyPoint, keyPoint],
  keyPlayers: { team: [keyPlayer], opponent: [keyPlayer] },
  lineup: [],
  basis: {
    asOf: "2026-12-27",
    season: 2026,
    team: teamBasis,
    opponent: teamBasis,
    opponentRecentGames: [],
  },
};

describe("getGamePredictionId", () => {
  it("予想した相手と今の対戦相手が同じなら id を返す", async () => {
    mockPrediction({ id: 3, opponentId: 6 });
    expect(await getGamePredictionId({ id: 1, opponentId: 6 })).toBe(3);
  });

  it("予想が無いときと、予想の後に対戦相手が変わったときは null を返す", async () => {
    mockPrediction(null);
    expect(await getGamePredictionId({ id: 1, opponentId: 6 })).toBeNull();
    mockPrediction({ id: 3, opponentId: 6 });
    expect(await getGamePredictionId({ id: 1, opponentId: 7 })).toBeNull();
  });
});

describe("getPrediction", () => {
  it("試合の予想と、予定のない相手との予想を返す", async () => {
    mockPrediction(prediction);
    expect(await getPrediction(3)).toMatchObject({ id: 3 });
    mockPrediction({ ...prediction, game: null });
    expect(await getPrediction(3)).toMatchObject({ id: 3 });
  });

  it("予想が無いときと、予想の後に対戦相手が変わったときは null を返す", async () => {
    mockPrediction(null);
    expect(await getPrediction(3)).toBeNull();
    mockPrediction({ ...prediction, game: { opponentId: 7 } });
    expect(await getPrediction(3)).toBeNull();
  });

  it.each([
    ["innings", [{ team: "1", opponent: 0 }]],
    ["keyPoints", [keyPoint]],
    ["keyPlayers", { team: [keyPlayer], opponent: [] }],
    ["lineup", [{ order: "1" }]],
    ["basis", { ...prediction.basis, asOf: null }],
  ])("%s の形が違うときは、そのまま返さずに止める", async (column, value) => {
    mockPrediction({ ...prediction, [column]: value });
    await expect(getPrediction(3)).rejects.toThrow();
  });
});

describe("getPredictions", () => {
  it("予想の後に対戦相手が変わった試合の予想は、一覧に出さない", async () => {
    vi.mocked(prisma.gamePrediction.findMany).mockResolvedValue([
      { id: 1, opponentId: 6, game: { opponentId: 6 } },
      { id: 2, opponentId: 6, game: { opponentId: 7 } },
      { id: 3, opponentId: 6, game: null },
    ] as never);
    expect((await getPredictions()).map((p) => p.id)).toEqual([1, 3]);
  });
});

describe("getHeadToHead", () => {
  it("予想した試合より前の、終了した試合だけを探す", async () => {
    vi.mocked(prisma.game.findMany).mockResolvedValue([]);
    const before = new Date("2026-12-30T13:00:00+09:00");
    await getHeadToHead(6, before);
    await getHeadToHead(6, null);
    const wheres = vi
      .mocked(prisma.game.findMany)
      .mock.calls.map(([args]) => args?.where);
    expect(wheres).toEqual([
      { opponentId: 6, event: { status: "completed", date: { lt: before } } },
      { opponentId: 6, event: { status: "completed" } },
    ]);
  });
});
