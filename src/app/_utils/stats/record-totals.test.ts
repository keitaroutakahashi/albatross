import {
  type Appearance,
  type RecordGame,
  summarizeRecordTotals,
  trackRecords,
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

describe("trackRecords", () => {
  const singles = (count: number) =>
    Array.from({ length: count }, () => plateAppearance("single"));

  const gameMember = (
    memberId: number,
    values: Partial<RecordGame["gameMembers"][number]> = {},
  ): RecordGame["gameMembers"][number] => ({
    memberId,
    member: { category: "regular" },
    stolenBases: 0,
    plateAppearances: [],
    pitchingResult: null,
    ...values,
  });

  const game = (values: Partial<RecordGame> = {}): RecordGame => ({
    result: "lose",
    teamScore: 0,
    opponentScore: 0,
    gameMembers: [],
    ...values,
  });

  it("チームの通算は、勝った試合・全員の安打・試合の得点を合計する", () => {
    const { team } = trackRecords([
      game({
        result: "win",
        teamScore: 5,
        gameMembers: [
          gameMember(1, { plateAppearances: singles(2) }),
          gameMember(2, { plateAppearances: singles(1) }),
        ],
      }),
      game({ result: "lose", teamScore: 3 }),
      game({ result: "draw", teamScore: 1 }),
      game({ result: null, teamScore: null }),
    ]);

    expect(team).toEqual({ wins: 1, hits: 3, runs: 9 });
  });

  it("助っ人の安打はチームの通算にだけ入れ、個人の記録にはしない", () => {
    const { team, members, games } = trackRecords([
      game({
        gameMembers: [
          gameMember(1, { plateAppearances: singles(1) }),
          gameMember(9, {
            member: { category: "guest" },
            plateAppearances: singles(10),
          }),
        ],
      }),
    ]);

    expect(team.hits).toBe(11);
    expect([...members.keys()]).toEqual([1]);
    expect(games[0].members.size).toBe(0);
  });

  it("選手ごとに試合をまたいで積み上げ、届いた試合に節目を付ける", () => {
    const first = game({
      gameMembers: [
        gameMember(1, { plateAppearances: singles(9) }),
        gameMember(2, { plateAppearances: singles(9) }),
      ],
    });
    const second = game({
      gameMembers: [
        gameMember(1, { plateAppearances: singles(1) }),
        gameMember(2),
      ],
    });
    const third = game({
      gameMembers: [gameMember(2, { plateAppearances: singles(1) })],
    });

    const { members, games } = trackRecords([first, second, third]);

    expect(members.get(1)).toMatchObject({ hits: 10, games: 2 });
    expect(members.get(2)).toMatchObject({ hits: 10, games: 3 });
    expect(games.map((g) => g.game)).toEqual([first, second, third]);
    expect(games.map((g) => [...g.members])).toEqual([
      [],
      [[1, [{ stat: "hits", target: 10 }]]],
      [[2, [{ stat: "hits", target: 10 }]]],
    ]);
  });

  it("勝利は、投げた試合の結果で数える", () => {
    const responsible = {
      inningsPitched: 7,
      partialOuts: null,
      strikeouts: 0,
      isResponsible: true,
    };
    const { members } = trackRecords([
      game({
        result: "win",
        gameMembers: [gameMember(1, { pitchingResult: responsible })],
      }),
      game({
        result: "lose",
        gameMembers: [gameMember(1, { pitchingResult: responsible })],
      }),
    ]);

    expect(members.get(1)).toMatchObject({ wins: 1, outs: 42 });
  });

  it("チームの節目も、届いた試合に付ける", () => {
    const { games } = trackRecords([
      game({ teamScore: 48 }),
      game({ teamScore: 1 }),
      game({ teamScore: 3 }),
    ]);

    expect(games.map((g) => g.team)).toEqual([
      [],
      [],
      [{ stat: "runs", target: 50 }],
    ]);
  });
});
