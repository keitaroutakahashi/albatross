import { ALL_SEASONS } from "@/app/_constants/stats";
import { getRecords } from "@/app/_features/records/api/get-records";
import { getTeamStats } from "@/app/_features/team/api/get-team-stats";
import type { AtBatResult, GameResult } from "@/generated/prisma/enums";
import prisma from "@/lib/prisma";

vi.mock("@/lib/prisma", () => ({
  default: { game: { findMany: vi.fn(), findFirst: vi.fn() } },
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

type NextGameInput = {
  eventId?: number;
  date?: string;
  opponentName?: string | null;
  participants: ReturnType<typeof member>[];
};

const mockNextGame = ({
  eventId = 100,
  date = "2026-08-01",
  opponentName = "次の相手",
  participants,
}: NextGameInput) =>
  vi.mocked(prisma.game.findFirst).mockResolvedValue({
    eventId,
    opponent: opponentName === null ? null : { name: opponentName },
    event: { date: new Date(`${date}T13:00:00+09:00`) },
    participants: participants.map(({ id }) => ({ memberId: id })),
  } as never);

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
      reach: [],
      soon: [],
      nextGame: null,
      grand: { achieved: [], close: [], challengers: [] },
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

  describe("リーチと、あと少し", () => {
    const getRows = async () => {
      const { reach, soon } = await getRecords();
      const toRows = (players: typeof soon) =>
        players.map(({ member, milestones }) => [
          member.name,
          ...milestones.map((m) => `${m.stat} ${m.remaining}`),
        ]);

      return { reach: toRows(reach), soon: toRows(soon) };
    };

    it("1 人を 1 回だけ出し、リーチがある選手は、あと少しに繰り返さない", async () => {
      mockGames([
        {
          eventId: 1,
          gameMembers: [
            play(member(1), { hits: 8, stolenBases: 9 }),
            play(member(2), { stolenBases: 8 }),
          ],
        },
      ]);

      expect(await getRows()).toEqual({
        reach: [["選手1", "stolenBases 1"]],
        soon: [["選手2", "stolenBases 2"]],
      });
    });

    it("選手は ID・名前・背番号だけを、節目は今の通算と残りを付けて返す", async () => {
      const no1 = member(1);
      mockGames([
        { eventId: 1, gameMembers: [play(no1, { hits: 9 })] },
        { eventId: 2, gameMembers: [play(no1)] },
      ]);

      expect((await getRecords()).reach).toEqual([
        {
          member: { id: 1, name: "選手1", uniformNumber: "1" },
          milestones: [
            {
              stat: "hits",
              current: 9,
              target: 10,
              remaining: 1,
            },
          ],
          playsNextGame: false,
        },
      ]);
    });

    it.each([
      { games: 25, soon: [["選手1", "hits 2"]] },
      { games: 26, soon: [] },
    ])(
      "打席が無かった試合もペースに含める（8 安打で $games 試合）",
      async ({ games, soon }) => {
        const no1 = member(1);
        mockGames(
          Array.from({ length: games }, (_, i) => ({
            eventId: i + 1,
            gameMembers: [play(no1, { hits: i === 0 ? 8 : 0 })],
          })),
        );

        expect(await getRows()).toEqual({ reach: [], soon });
      },
    );

    it("見込みも記録も同じなら、背番号順に並べる", async () => {
      mockGames([
        {
          eventId: 1,
          gameMembers: [
            play(member(10), { hits: 9 }),
            play(member(2), { hits: 9 }),
          ],
        },
      ]);

      expect((await getRows()).reach).toEqual([
        ["選手2", "hits 1"],
        ["選手10", "hits 1"],
      ]);
    });

    it("退団した選手と助っ人は出さない", async () => {
      const retired = member(1, { isActive: false });
      const guest = member(2, { category: "guest", uniformNumber: null });
      mockGames([
        {
          eventId: 1,
          gameMembers: [
            play(retired, { hits: 9, stolenBases: 8 }),
            play(guest, { hits: 8, stolenBases: 9 }),
          ],
        },
      ]);

      expect(await getRows()).toEqual({ reach: [], soon: [] });
    });
  });

  describe("次の試合", () => {
    const [no1, no2, no3] = [member(1), member(2), member(3)];
    const guest = member(9, { category: "guest", uniformNumber: null });

    beforeEach(() => {
      mockGames([
        {
          eventId: 1,
          gameMembers: [
            play(no1, { hits: 8, stolenBases: 9 }),
            play(no2, { stolenBases: 19 }),
            play(no3, { hits: 8 }),
            play(guest, { hits: 9 }),
          ],
        },
      ]);
    });

    it("まだ始まっていない予定の公式戦を、開催日と試合番号の順に 1 件探す", async () => {
      const now = new Date("2026-07-20T12:00:00+09:00");
      vi.useFakeTimers({ now });

      try {
        await getRecords();
      } finally {
        vi.useRealTimers();
      }

      expect(prisma.game.findFirst).toHaveBeenCalledWith(
        expect.objectContaining({
          where: {
            gameType: "official",
            event: { status: "scheduled", date: { gte: now } },
          },
          orderBy: [{ event: { date: "asc" } }, { gameNumber: "asc" }],
        }),
      );
    });

    it.each([
      {
        name: "1 人なら、その選手を先頭に出す",
        participants: [no1, no3, guest],
        expected: [
          ["選手1", true],
          ["選手2", false],
        ],
      },
      {
        name: "2 人なら、早く届きそうな順のままにする",
        participants: [no1, no2],
        expected: [
          ["選手2", true],
          ["選手1", true],
        ],
      },
      {
        name: "いなければ、早く届きそうな順のままにする",
        participants: [no3, guest],
        expected: [
          ["選手2", false],
          ["選手1", false],
        ],
      },
    ])("参加するリーチの選手が$name", async ({ participants, expected }) => {
      mockNextGame({ participants });

      const { reach } = await getRecords();

      expect(reach.map((p) => [p.member.name, p.playsNextGame])).toEqual(
        expected,
      );
    });

    it("参加メンバーにリーチの選手がいれば、試合の情報だけを返す", async () => {
      mockNextGame({
        eventId: 30,
        date: "2026-08-02",
        opponentName: null,
        participants: [no1],
      });

      expect((await getRecords()).nextGame).toEqual({
        eventId: 30,
        date: "2026.08.02",
        opponentName: null,
      });
    });

    it("参加メンバーのリーチが大記録だけなら、null にする", async () => {
      mockGames([
        {
          eventId: 1,
          gameMembers: [play(no1, { hits: 49 }), play(no2, { hits: 19 })],
        },
      ]);
      mockNextGame({ participants: [no1] });

      const { nextGame, reach, grand } = await getRecords();

      expect(nextGame).toBeNull();
      expect(reach.map((p) => [p.member.name, p.playsNextGame])).toEqual([
        ["選手2", false],
      ]);
      expect(
        grand.close.map((c) => `${c.member.name} ${c.milestone.remaining}`),
      ).toContain("選手1 1");
    });

    it.each([
      { name: "参加メンバーがまだ決まっていなければ", participants: [] },
      {
        name: "参加メンバーにリーチの選手がいなければ",
        participants: [no3, guest],
      },
    ])("$name、null にする", async ({ participants }) => {
      mockNextGame({ participants });

      expect((await getRecords()).nextGame).toBeNull();
    });

    it("予定の公式戦が無ければ、null にする", async () => {
      vi.mocked(prisma.game.findFirst).mockResolvedValue(null);

      expect((await getRecords()).nextGame).toBeNull();
    });
  });

  describe("大記録", () => {
    it("届いた大記録を、退団した選手も含めて、試合の情報と一緒に新しい順に返す", async () => {
      const no1 = member(1);
      const retired = member(2, { isActive: false });
      mockGames([
        {
          eventId: 1,
          date: "2025-04-05",
          opponentName: null,
          gameMembers: [play(no1, { hits: 50 }), play(retired, { hits: 40 })],
        },
        // 60 安打は節目だが、大記録ではない
        { eventId: 2, gameMembers: [play(no1, { hits: 10 })] },
        {
          eventId: 3,
          date: "2026-06-06",
          opponentName: "相手C",
          gameMembers: [
            play(retired, { doubles: 10 }),
            play(no1, { hits: 40 }),
          ],
        },
      ]);

      const { grand } = await getRecords();

      const first = { id: 1, name: "選手1", uniformNumber: "1" };
      const second = { id: 2, name: "選手2", uniformNumber: "2" };
      const game1 = { eventId: 1, date: "2025.04.05", opponentName: null };
      const game3 = { eventId: 3, date: "2026.06.06", opponentName: "相手C" };
      expect(grand.achieved).toEqual([
        { ...game3, member: first, milestone: { stat: "hits", target: 100 } },
        { ...game3, member: second, milestone: { stat: "hits", target: 50 } },
        {
          ...game3,
          member: second,
          milestone: { stat: "doubles", target: 10 },
        },
        { ...game1, member: first, milestone: { stat: "hits", target: 50 } },
      ]);
    });

    it("1 試合で次の節目まで越えても、大記録を落とさない", async () => {
      const no1 = member(1);
      mockGames([
        {
          eventId: 1,
          gameMembers: [play(no1, { pitching: { strikeouts: 48 } })],
        },
        {
          eventId: 2,
          gameMembers: [play(no1, { pitching: { strikeouts: 13 } })],
        },
      ]);

      const { grand } = await getRecords();

      expect(grand.achieved.map((a) => [a.eventId, a.milestone])).toEqual([
        [2, { stat: "strikeouts", target: 50 }],
      ]);
    });

    it("助っ人の大記録は出さない", async () => {
      mockGames([
        {
          eventId: 1,
          gameMembers: [play(member(1, { category: "guest" }), { hits: 50 })],
        },
      ]);

      expect((await getRecords()).grand).toEqual({
        achieved: [],
        close: [],
        challengers: [],
      });
    });

    describe("次の大記録", () => {
      const players = [
        member(1, { isActive: false }),
        member(2, { category: "guest" }),
        member(3),
        member(4),
        member(5),
      ];
      const stolenBases = [49, 48, 40, 30, 40];

      const mockStolenBases = (gameCount: number) =>
        mockGames(
          Array.from({ length: gameCount }, (_, i) => ({
            eventId: i + 1,
            gameMembers: players.map((player, j) =>
              play(player, { stolenBases: i === 0 ? stolenBases[j] : 0 }),
            ),
          })),
        );

      const challenger = (id: number, current: number) => ({
        member: { id, name: `選手${id}`, uniformNumber: String(id) },
        milestone: {
          stat: "stolenBases",
          current,
          target: 50,
          remaining: 50 - current,
        },
      });

      it("いちばん近い選手は、在籍中の正規メンバーから、並んだら全員を返す", async () => {
        // 選手3 と 選手5 は、残り 10 盗塁に 7.5 試合
        mockStolenBases(30);

        const { grand } = await getRecords();

        expect(grand.close).toEqual([]);
        expect(grand.challengers[0]).toEqual({
          stat: "stolenBases",
          players: [challenger(3, 40), challenger(5, 40)],
        });
        expect(grand.challengers.map((c) => c.stat)).toEqual([
          "stolenBases",
          "games",
        ]);
      });

      it("もうすぐ届く選手は、在籍中の正規メンバーから、早く届きそうな順に返す", async () => {
        mockStolenBases(1);

        const { grand } = await getRecords();

        // 残り 20 盗塁の選手4 は、まだ遠いので入れない
        expect(grand.close).toEqual([challenger(3, 40), challenger(5, 40)]);
        expect(grand.challengers.map((c) => c.stat)).toEqual(["games"]);
      });
    });
  });
});
