/** collect-prediction-data.ts が出力し、save-prediction.ts が読む JSON のうち、保存に使う部分の形 */
import { z } from "zod";
import {
  basisSchema,
  lineupSchema,
} from "@/app/_features/predictions/schemas/prediction";

export const predictionDataSchema = z.object({
  opponentId: z.int(),
  /** 予定のない相手との予想では null */
  gameId: z.int().nullable(),
  opponentUrl: z.string(),
  formulaVersion: z.string(),
  runs: z.object({ team: z.number(), opponent: z.number() }),
  lineup: lineupSchema,
  basis: basisSchema,
  /** キーマンに選べる選手 */
  playerNames: z.object({
    team: z.array(z.string()),
    opponent: z.array(z.string()),
  }),
});

export type PredictionData = z.infer<typeof predictionDataSchema>;
