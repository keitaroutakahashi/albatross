import { hitResults } from "@/app/_features/games/utils/at-bat-result";
import type { AtBatResult } from "@/generated/prisma/enums";

export type StreakType = "hit" | "onBase";

export type Streak = {
  type: StreakType;
  /** 続いている試合数（維持しただけの試合は数えない） */
  games: number;
};

/** この試合数以上続いていれば表示する */
const MIN_STREAK_GAMES = 2;

const walkResults: AtBatResult[] = ["walk", "hitByPitch"];

type Effect = "extend" | "keep" | "end";

/**
 * 連続試合安打への影響。公認野球規則に合わせ、
 * 全打席が四死球か犠打の試合では途切れず、犠飛だけで無安打の試合では途切れる。
 */
const getHitEffect = (results: AtBatResult[]): Effect => {
  if (results.some((r) => hitResults.includes(r))) return "extend";

  return results.every((r) => walkResults.includes(r) || r === "sacrificeHit")
    ? "keep"
    : "end";
};

/**
 * 連続試合出塁への影響。出塁率の計算に合わせ、安打と四死球だけを出塁とし、
 * 出塁率の分母に入らない犠打だけの試合では途切れない。
 */
const getOnBaseEffect = (results: AtBatResult[]): Effect => {
  if (results.some((r) => hitResults.includes(r) || walkResults.includes(r))) {
    return "extend";
  }

  return results.every((r) => r === "sacrificeHit") ? "keep" : "end";
};

const countStreak = (
  games: AtBatResult[][],
  getEffect: (results: AtBatResult[]) => Effect,
): number => {
  let count = 0;

  for (const results of games.toReversed()) {
    const effect = getEffect(results);
    if (effect === "end") break;
    if (effect === "extend") count += 1;
  }

  return count;
};

/**
 * 継続中の連続試合安打・連続試合出塁を返す。
 * 安打があれば必ず出塁もしているため、試合数が同じときは安打だけを返す。
 *
 * @param games 出場した試合ごとの打席結果（古い順）。欠場した試合は含めない
 */
export const getCurrentStreaks = (games: AtBatResult[][]): Streak[] => {
  const hit = countStreak(games, getHitEffect);
  const onBase = countStreak(games, getOnBaseEffect);

  const streaks: Streak[] = [
    { type: "hit", games: hit },
    ...(onBase > hit ? [{ type: "onBase" as const, games: onBase }] : []),
  ];

  return streaks.filter((s) => s.games >= MIN_STREAK_GAMES);
};
