import type { Route } from "next";

/**
 * シーズンまとめのページがある年度。
 * まとめは年度ごとに独立したページ（UI も自由）にするため、作ったらここに足す。
 */
export const SEASON_REVIEW_PAGES: { season: number; path: Route }[] = [
  { season: 2026, path: "/season-review/2026" },
];
