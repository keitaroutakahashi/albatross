import type { PredictionDetail } from "@/app/_features/predictions/api/get-predictions";
import { formatAsMDWithColon } from "@/app/_utils/date/date";
import {
  toOutcomePercents,
  toPredictedScore,
} from "@/app/_utils/stats/prediction";

/** 予想の共有情報（ページのタイトル・説明）。LINE で共有したときにも表示される */
export const toPredictionShare = (
  prediction: Pick<
    PredictionDetail,
    | "opponent"
    | "game"
    | "winProbability"
    | "drawProbability"
    | "teamRuns"
    | "opponentRuns"
    | "keyPoints"
  >,
) => {
  const { win, draw, lose } = toOutcomePercents({
    win: prediction.winProbability,
    draw: prediction.drawProbability,
  });
  const score = toPredictedScore({
    team: prediction.teamRuns,
    opponent: prediction.opponentRuns,
  });
  const matchup = `vs ${prediction.opponent.name}`;
  const canceled = prediction.game?.event.status === "canceled";
  const points = prediction.keyPoints.map((point) => point.title).join("、");

  return {
    title: prediction.game
      ? `${formatAsMDWithColon(prediction.game.event.date)} ${matchup} 試合予想${canceled ? "（中止）" : ""}`
      : `${matchup} 模擬戦`,
    description: `勝ち ${win}%・引き分け ${draw}%・負け ${lose}%、予想スコア ${score.team}-${score.opponent}。攻略ポイント: ${points}`,
  };
};
