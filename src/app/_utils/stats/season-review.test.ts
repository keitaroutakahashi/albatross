import {
  buildAwards,
  buildMemberReviews,
  type SeasonBatting,
  type SeasonRows,
} from "@/app/_utils/stats/season-review";

const batting = (
  memberId: number,
  overrides: Partial<SeasonBatting> = {},
): SeasonBatting => ({
  memberId,
  name: `選手${memberId}`,
  uniformNumber: String(memberId),
  games: 3,
  atBats: 10,
  hits: 0,
  homeRuns: 0,
  rbi: 0,
  stolenBases: 0,
  walks: 0,
  average: 0,
  isQualified: true,
  ...overrides,
});

const rows = (overrides: Partial<SeasonRows> = {}): SeasonRows => ({
  batting: [],
  pitching: [],
  contribution: [],
  eventCount: 0,
  ...overrides,
});

const contribution = (memberId: number, attendedCount: number) => ({
  memberId,
  name: `選手${memberId}`,
  uniformNumber: String(memberId),
  attendedCount,
  mvpCount: 0,
});

describe("buildAwards", () => {
  it("同じ値の選手は全員を表彰する", () => {
    const awards = buildAwards(
      rows({
        batting: [batting(1, { rbi: 5 }), batting(2, { rbi: 5 })],
      }),
    );

    expect(awards).toHaveLength(1);
    expect(awards[0].title).toBe("打点王");
    expect(awards[0].winners.map((w) => w.memberId)).toEqual([1, 2]);
  });

  it("首位打者は規定打席に達した選手から選ぶ", () => {
    const awards = buildAwards(
      rows({
        batting: [
          batting(1, { hits: 1, average: 1, isQualified: false }),
          batting(2, { hits: 3, average: 0.3 }),
        ],
      }),
    );

    expect(awards[0]).toMatchObject({ title: "首位打者", value: ".300" });
    expect(awards[0].winners[0].memberId).toBe(2);
  });

  it("皆勤賞はすべてのイベントに参加した選手だけ", () => {
    const awards = buildAwards(
      rows({
        eventCount: 2,
        contribution: [contribution(1, 2), contribution(2, 1)],
      }),
    );

    expect(awards.map((a) => a.title)).toEqual(["皆勤賞"]);
    expect(awards[0].winners.map((w) => w.memberId)).toEqual([1]);
  });
});

describe("buildMemberReviews", () => {
  it("参加率が 30% 以上の選手だけを対象にする", () => {
    const reviews = buildMemberReviews(
      rows({
        eventCount: 10,
        contribution: [contribution(1, 3), contribution(2, 2)],
      }),
      [],
    );

    expect(reviews.map((r) => r.memberId)).toEqual([1]);
  });

  it("打席のない選手にも見どころが出る", () => {
    const [review] = buildMemberReviews(
      rows({ eventCount: 4, contribution: [contribution(1, 4)] }),
      [],
    );

    expect(review.batting).toBeNull();
    expect(review.highlights).toEqual([{ text: "4 回参加", rank: 1 }]);
  });

  it("チーム内の順位が高い記録を先に、3 件まで出す", () => {
    const others = [2, 3, 4].map((id) => batting(id, { hits: 9, rbi: 9 }));
    const reviews = buildMemberReviews(
      rows({
        eventCount: 1,
        batting: [
          batting(1, { hits: 1, rbi: 1, stolenBases: 8, walks: 1 }),
          ...others,
        ],
        contribution: [contribution(1, 1)],
      }),
      [],
    );

    expect(reviews[0].highlights).toEqual([
      { text: "盗塁 8", rank: 1 },
      { text: "四死球で 1 回出塁", rank: 1 },
      { text: "1 回参加", rank: 1 },
    ]);
  });
});
