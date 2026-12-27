import { z } from "zod";
import { Position } from "@/generated/prisma/enums";

/**
 * 試合予想（GamePrediction）の JSON 列の形。
 * 保存するスクリプトと公開ページの両方が、これで検証してから使う
 */

const shortText = (max: number) => z.string().trim().min(1).max(max);

/** 1 回から順の、イニング別の予想得点 */
export const inningsSchema = z
  .array(
    z.object({
      team: z.int().min(0).max(30),
      opponent: z.int().min(0).max(30),
    }),
  )
  .min(5)
  .max(9);

export const keyPointsSchema = z
  .array(z.object({ title: shortText(30), body: shortText(140) }))
  .length(3);

const keyPlayerSchema = z.object({
  /** 例: 山田(15) */
  name: shortText(30),
  role: z.enum(["batter", "pitcher"]),
  /** 根拠の成績。例: 打率 .538・二塁打 7 本 */
  stats: shortText(60),
  comment: shortText(100),
});

export const keyPlayersSchema = z.object({
  opponent: z.array(keyPlayerSchema).min(1).max(3),
  team: z.array(keyPlayerSchema).min(1).max(3),
});

export const lineupSchema = z.array(
  z.object({
    order: z.int(),
    memberId: z.int(),
    name: z.string(),
    uniformNumber: z.string().nullable(),
    position: z.enum(Position).nullable(),
    /** 助っ人は選手ページが無い */
    isGuest: z.boolean(),
  }),
);

const teamBasisSchema = z.object({
  games: z.int(),
  wins: z.int(),
  losses: z.int(),
  draws: z.int(),
  runsForAverage: z.number().nullable(),
  runsAgainstAverage: z.number().nullable(),
  battingAverage: z.number().nullable(),
  /** 打席のうち四死球を選んだ割合 */
  walkRate: z.number().nullable(),
  /** 対戦した打者のうち四死球を与えた割合 */
  walksAllowedRate: z.number().nullable(),
  stolenBasesPerGame: z.number().nullable(),
});

export const basisSchema = z.object({
  /** 成績を取得した日 (YYYY-MM-DD) */
  asOf: z.string(),
  /** 成績を比べる年 */
  season: z.int(),
  team: teamBasisSchema,
  opponent: teamBasisSchema,
  /** 相手の直近の試合（新しい順） */
  opponentRecentGames: z.array(
    z.object({
      date: z.string(),
      opponent: z.string(),
      runsFor: z.int(),
      runsAgainst: z.int(),
    }),
  ),
});

/** AI が書く部分。勝率と予想得点は含めない（計算で決める） */
export const predictionTextSchema = z.object({
  scenario: shortText(300),
  innings: inningsSchema,
  keyPoints: keyPointsSchema,
  keyPlayers: keyPlayersSchema,
});

export type KeyPlayers = z.infer<typeof keyPlayersSchema>;
export type Lineup = z.infer<typeof lineupSchema>;
export type TeamBasis = z.infer<typeof teamBasisSchema>;
export type Basis = z.infer<typeof basisSchema>;
