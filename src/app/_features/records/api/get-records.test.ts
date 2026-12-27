import { ALL_SEASONS } from "@/app/_constants/stats";
import { getRecords } from "@/app/_features/records/api/get-records";
import { getTeamStats } from "@/app/_features/team/api/get-team-stats";
import type { AtBatResult, GameResult } from "@/generated/prisma/enums";
import prisma from "@/lib/prisma";

vi.mock("@/lib/prisma", () => ({
  default: { game: { findMany: vi.fn() } },
}));

const member = (
  id: number,
  values: {
    uniformNumber?: string | null;
    category?: "regular" | "guest";
    isActive?: boolean;
  } = {},
) => ({
  id,
  name: `選手${id}`,
  uniformNumber: String(id),
  category: "regular",
  isActive: true,
  batHand: "right",
  ...values,
});

type PlayInput = {
  hits?: number;
  doubles?: number;
  stolenBases?: number;
  pitching?: {
    inningsPitched?: number;
    partialOuts?: number;
    strikeouts?: number;
    isResponsible?: boolean;
  };
};

const play = (
  player: ReturnType<typeof member>,
  { hits = 0, doubles = 0, stolenBases = 0, pitching }: PlayInput = {},
) => ({
  gameId: 0,
  memberId: player.id,
  member: player,
  battingOrder: null,
  stolenBases,
  plateAppearances: [
    ...Array.from({ length: hits }, (): AtBatResult => "single"),
    ...Array.from({ length: doubles }, (): AtBatResult => "double"),
  ].map((result, i) => ({
    result,
    rbi: 0,
    isScoringPosition: false,
    direction: null,
    atBatInGame: i + 1,
  })),
  pitchingResult: pitching
    ? {
        pitchingOrder: 1,
        inningsPitched: 0,
        partialOuts: null,
        strikeouts: 0,
        isResponsible: false,
        earnedRuns: 0,
        runs: 0,
        walks: 0,
        hitByPitches: 0,
        hitsAllowed: 0,
        homeRunsAllowed: 0,
        pitchCount: null,
        ...pitching,
      }
    : null,
});

type GameInput = {
  eventId: number;
  date?: string;
  opponentName?: string | null;
  result?: GameResult | null;
  teamScore?: number | null;
  teamForfeitedRuns?: number;
  gameMembers?: ReturnType<typeof play>[];
};

const game = ({
  eventId,
  date = "2026-04-01",
  opponentName = "相手",
  result = "lose",
  teamScore = 0,
  teamForfeitedRuns = 0,
  gameMembers = [],
}: GameInput) => ({
  id: eventId,
  eventId,
  result,
  teamScore,
  opponentScore: 0,
  teamForfeitedRuns,
  opponentForfeitedRuns: null,
  isFirstBatting: null,
  opponent: opponentName === null ? null : { id: 1, name: opponentName },
  ground: null,
  gameWeather: null,
  innings: [],
  event: { date: new Date(`${date}T13:00:00+09:00`) },
  gameMembers,
});

/** 渡した順（古い順）に取得できたことにする */
const mockGames = (games: GameInput[]) =>
  vi.mocked(prisma.game.findMany).mockResolvedValue(games.map(game) as never);

describe("getRecords", () => {
  it("終了した公式戦を、年度で絞らず、開催日と試合番号の古い順に取得する", async () => {
    mockGames([]);

    await getRecords();

    expect(prisma.game.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { gameType: "official", event: { status: "completed" } },
        orderBy: [{ event: { date: "asc" } }, { gameNumber: "asc" }],
      }),
    );
  });

  it("試合が無くても、チームの次の節目は返す", async () => {
    mockGames([]);

    expect(await getRecords()).toEqual({
      team: [
        { stat: "wins", current: 0, target: 10, remaining: 10 },
        { stat: "hits", current: 0, target: 50, remaining: 50 },
        { stat: "runs", current: 0, target: 50, remaining: 50 },
      ],
      near: [],
      achievements: [],
    });
  });

  describe("チームの通算", () => {
    const games: GameInput[] = [
      {
        eventId: 1,
        result: "win",
        teamScore: 7,
        teamForfeitedRuns: 3,
        gameMembers: [
          play(member(1), { hits: 3 }),
          play(member(2, { category: "guest" }), { hits: 2, doubles: 1 }),
        ],
      },
      {
        eventId: 2,
        result: "lose",
        teamScore: 4,
        gameMembers: [play(member(3, { isActive: false }), { hits: 1 })],
      },
      { eventId: 3, result: null, teamScore: null },
    ];

    it("献上点と未入力の得点は数えず、助っ人と退団した選手の安打は数える", async () => {
      mockGames(games);

      const { team } = await getRecords();

      expect(team.map(({ stat, current }) => [stat, current])).toEqual([
        ["wins", 1],
        ["hits", 7],
        ["runs", 11],
      ]);
    });

    it("チーム成績ページの全年度と一致する", async () => {
      mockGames(games);

      const { team } = await getRecords();
      const { record, batting } = await getTeamStats(ALL_SEASONS);

      expect(team.map((m) => m.current)).toEqual([
        record.wins,
        batting.hits,
        record.runsScored,
      ]);
    });
  });

  describe("もうすぐ達成", () => {
    it("残りが少ない順、記録の順、背番号順に並べる", async () => {
      const [no10, no2, no1] = [member(10), member(2), member(1)];
      mockGames([
        {
          eventId: 1,
          gameMembers: [
            play(no10, { hits: 9 }),
            play(no2, { hits: 8, stolenBases: 9 }),
            // 26 アウトなら、10 回まで残り 1 回 1/3
            play(no1, {
              hits: 8,
              pitching: { inningsPitched: 8, partialOuts: 2 },
            }),
          ],
        },
        { eventId: 2, gameMembers: [play(member(3), { hits: 9 })] },
      ]);

      const { near } = await getRecords();

      expect(
        near.map(({ member: { uniformNumber }, milestone }) => [
          uniformNumber,
          milestone.stat,
          milestone.remaining,
        ]),
      ).toEqual([
        ["3", "hits", 1],
        ["10", "hits", 1],
        ["2", "stolenBases", 1],
        ["1", "outs", 4],
        ["1", "hits", 2],
        ["2", "hits", 2],
      ]);
    });

    it("選手は、ID・名前・背番号だけを返す", async () => {
      mockGames([{ eventId: 1, gameMembers: [play(member(1), { hits: 9 })] }]);

      expect((await getRecords()).near).toEqual([
        {
          member: { id: 1, name: "選手1", uniformNumber: "1" },
          milestone: { stat: "hits", current: 9, target: 10, remaining: 1 },
        },
      ]);
    });

    it("退団した選手と助っ人は出さない", async () => {
      mockGames([
        {
          eventId: 1,
          gameMembers: [
            play(member(1, { isActive: false }), { hits: 9 }),
            play(member(2, { category: "guest", uniformNumber: null }), {
              hits: 9,
            }),
          ],
        },
      ]);

      expect((await getRecords()).near).toEqual([]);
    });
  });

  describe("達成した記録", () => {
    it("節目に届いた試合だけを、試合の情報と一緒に新しい順に返す", async () => {
      const [no1, no2] = [member(1), member(2)];
      mockGames([
        {
          eventId: 1,
          date: "2025-04-05",
          opponentName: null,
          teamScore: 50,
          gameMembers: [play(no2, { hits: 10 }), play(no1, { doubles: 10 })],
        },
        { eventId: 2, date: "2025-05-03", gameMembers: [play(no1)] },
        {
          eventId: 3,
          date: "2026-06-06",
          opponentName: "相手C",
          gameMembers: [play(no1, { hits: 10 })],
        },
      ]);

      expect((await getRecords()).achievements).toEqual([
        {
          eventId: 3,
          date: "2026.06.06",
          opponentName: "相手C",
          team: [],
          members: [
            {
              member: { id: 1, name: "選手1", uniformNumber: "1" },
              milestone: { stat: "hits", target: 20 },
            },
          ],
        },
        {
          eventId: 1,
          date: "2025.04.05",
          opponentName: null,
          team: [{ stat: "runs", target: 50 }],
          members: [
            {
              member: { id: 1, name: "選手1", uniformNumber: "1" },
              milestone: { stat: "hits", target: 10 },
            },
            {
              member: { id: 1, name: "選手1", uniformNumber: "1" },
              milestone: { stat: "doubles", target: 10 },
            },
            {
              member: { id: 2, name: "選手2", uniformNumber: "2" },
              milestone: { stat: "hits", target: 10 },
            },
          ],
        },
      ]);
    });

    it("同じ日の 2 試合は、節目に届いた方の試合に付け、あとの試合を先に出す", async () => {
      const no1 = member(1);
      mockGames([
        { eventId: 8, gameMembers: [play(no1, { hits: 10 })] },
        { eventId: 5, gameMembers: [play(no1, { hits: 10 })] },
      ]);

      const { achievements } = await getRecords();

      expect(
        achievements.map(({ eventId, members }) => [
          eventId,
          members[0].milestone.target,
        ]),
      ).toEqual([
        [5, 20],
        [8, 10],
      ]);
    });

    it("退団した選手の節目は残し、助っ人の節目は出さない", async () => {
      mockGames([
        {
          eventId: 1,
          gameMembers: [
            play(member(1, { isActive: false }), { hits: 10 }),
            play(member(2, { category: "guest" }), { hits: 10 }),
          ],
        },
        {
          eventId: 2,
          gameMembers: [play(member(2, { category: "guest" }), { hits: 10 })],
        },
      ]);

      const { achievements } = await getRecords();

      expect(achievements).toHaveLength(1);
      expect(achievements[0].members.map((m) => m.member.name)).toEqual([
        "選手1",
      ]);
    });

    it("投球回は、29 アウトでは 10 回に届かず、30 アウトで届く", async () => {
      const no1 = member(1);
      mockGames([
        {
          eventId: 1,
          gameMembers: [
            play(no1, { pitching: { inningsPitched: 9, partialOuts: 2 } }),
          ],
        },
        {
          eventId: 2,
          gameMembers: [play(no1, { pitching: { partialOuts: 1 } })],
        },
      ]);

      const { achievements } = await getRecords();

      expect(achievements.map((a) => a.eventId)).toEqual([2]);
      expect(achievements[0].members[0].milestone).toEqual({
        stat: "outs",
        target: 30,
      });
    });

    it("勝利は、責任投手で、勝った試合だけを数える", async () => {
      const no1 = member(1);
      const responsible = { pitching: { isResponsible: true } };
      const wins = (eventId: number): GameInput => ({
        eventId,
        result: "win",
        gameMembers: [play(no1, responsible)],
      });
      mockGames([
        wins(1),
        wins(2),
        wins(3),
        wins(4),
        {
          eventId: 5,
          result: "win",
          gameMembers: [play(no1, { pitching: { isResponsible: false } })],
        },
        { ...wins(6), result: "lose" },
        wins(7),
      ]);

      const { achievements } = await getRecords();

      expect(achievements.map((a) => a.eventId)).toEqual([7]);
      expect(achievements[0].members.map((m) => m.milestone)).toEqual([
        { stat: "wins", target: 5 },
      ]);
    });
  });
});
