import {
  toGameShare,
  toPracticeShare,
} from "@/app/_features/share/event-share";

const game = {
  event: {
    // 2026-07-30 13:00 JST
    date: new Date("2026-07-30T04:00:00Z"),
    status: "completed" as const,
    cancelReason: null,
  },
  gameType: "official" as const,
  league: { name: "草野球リーグ" },
  opponent: { name: "サンダース" },
  ground: { name: "潮見野球場" },
  groundCourt: "A面",
  teamScore: 11,
  opponentScore: 5,
  teamForfeitedRuns: null,
  opponentForfeitedRuns: null,
  result: "win" as const,
  mvps: [{ participant: { member: { name: "選手A" } } }],
};

describe("toGameShare", () => {
  it("終了した試合は、日付・相手・スコアをタイトルと説明に入れる", () => {
    const share = toGameShare(game);

    expect(share.title).toBe("7.30 vs サンダース 11-5");
    expect(share.description).toBe(
      "2026年7月30日(木) 草野球リーグ サンダース戦 11-5 で勝ち。潮見野球場 A面",
    );
    expect(share.image).toEqual({
      status: "completed",
      headline: "2026.07.30 (木)　草野球リーグ",
      opponent: "サンダース",
      ground: "潮見野球場 A面",
      score: "11 - 5",
      result: "win",
      mvp: "選手A",
    });
  });

  it("点数は献上点を含める（勝敗の判定と合わせる）", () => {
    const share = toGameShare({
      ...game,
      teamScore: 3,
      opponentScore: 5,
      teamForfeitedRuns: 4,
    });

    expect(share.title).toBe("7.30 vs サンダース 7-5");
  });

  it("点数が未入力の終了した試合は、点数と勝敗を出さない", () => {
    const share = toGameShare({
      ...game,
      teamScore: null,
      opponentScore: null,
      result: null,
      mvps: [],
    });

    expect(share.title).toBe("7.30 vs サンダース");
    expect(share.image).toMatchObject({
      score: null,
      result: null,
      mvp: null,
    });
  });

  it("MVP が 4 人以上なら、2 人の名前と残りの人数にまとめる", () => {
    const mvps = ["A", "B", "C", "D"].map((name) => ({
      participant: { member: { name } },
    }));

    expect(toGameShare({ ...game, mvps }).image).toMatchObject({
      mvp: "A・B ほか2名",
    });
  });

  it("予定の試合は、日時と会場を出し、点数と MVP は出さない", () => {
    const share = toGameShare({
      ...game,
      event: { ...game.event, status: "scheduled" },
    });

    expect(share.title).toBe("7.30 vs サンダース（予定）");
    expect(share.description).toBe(
      "2026年7月30日(木) 13:00 開始 草野球リーグ サンダース戦。潮見野球場 A面",
    );
    expect(share.image).toEqual({
      status: "scheduled",
      date: "07.30 (木)",
      time: "13:00",
      opponent: "サンダース",
      ground: "潮見野球場 A面",
      cancelReason: null,
    });
  });

  it("中止の試合は、中止と理由が分かる", () => {
    const share = toGameShare({
      ...game,
      event: { ...game.event, status: "canceled", cancelReason: "雨天" },
    });

    expect(share.title).toBe("7.30 vs サンダース（中止）");
    expect(share.description).toContain("中止（雨天）");
    expect(share.image).toMatchObject({
      status: "canceled",
      cancelReason: "雨天",
    });
  });

  it("相手が未定で、リーグがない練習試合", () => {
    const share = toGameShare({
      ...game,
      gameType: "practice",
      league: null,
      opponent: null,
      ground: null,
      groundCourt: null,
    });

    expect(share.title).toBe("7.30 vs 未定 11-5");
    expect(share.image).toMatchObject({
      headline: "2026.07.30 (木)　練習試合",
      ground: "",
    });
    expect(share.description).toBe(
      "2026年7月30日(木) 練習試合 対戦相手未定 11-5 で勝ち。",
    );
  });
});

describe("toPracticeShare", () => {
  const practice = {
    event: { ...game.event, status: "scheduled" as const },
    ground: { name: "潮見野球場" },
    groundCourt: null,
  };

  it("練習は日付と会場を出す", () => {
    expect(toPracticeShare(practice)).toEqual({
      title: "7.30 練習",
      description: "2026年7月30日(木) 13:00 開始の練習。潮見野球場",
    });
  });

  it("中止の練習は中止と分かる", () => {
    const share = toPracticeShare({
      ...practice,
      event: { ...practice.event, status: "canceled" },
    });

    expect(share.title).toBe("7.30 練習（中止）");
    expect(share.description).toContain("中止");
  });
});
