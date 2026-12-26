import { getMonthInJst } from "@/app/_utils/date/date";

/** 年度の表示名。例: 2026年度シーズン */
export const formatSeason = (season: number | string) =>
  `${season}年度シーズン`;

/** 同じクエリが複数あるときは、useSearchParams().get() に合わせて最初の値を使う */
export const parseSeason = (value?: string | string[]): string | undefined => {
  const season = Array.isArray(value) ? value[0] : value;

  return season && /^\d{4}$/.test(season) ? season : undefined;
};

/** オフの月。3 月からは新しい年度のシーズン */
const OFF_SEASON_MONTHS = [12, 1, 2];

export const isOffSeason = (date: Date): boolean =>
  OFF_SEASON_MONTHS.includes(getMonthInJst(date));
