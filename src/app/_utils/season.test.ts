import { formatSeason, isOffSeason } from "@/app/_utils/season";

describe("formatSeason", () => {
  it("年度に「年度シーズン」を付けて返す", () => {
    expect(formatSeason(2026)).toBe("2026年度シーズン");
    expect(formatSeason("2025")).toBe("2025年度シーズン");
  });
});

describe("isOffSeason", () => {
  it.each([
    // 日本時間の月の境目
    ["2026-11-30T23:59:00+09:00", false],
    ["2026-12-01T00:00:00+09:00", true],
    ["2027-02-28T23:59:00+09:00", true],
    ["2027-03-01T00:00:00+09:00", false],
  ])("%s は %s", (date, expected) => {
    expect(isOffSeason(new Date(date))).toBe(expected);
  });
});
