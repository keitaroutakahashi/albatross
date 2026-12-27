import Image from "next/image";
import { InitialIcon } from "@/app/_components/ui/initial-icon";
import type { PredictionDetail } from "@/app/_features/predictions/api/get-predictions";
import {
  formatAsDayName,
  formatAsFullDate,
  formatAsTime24,
} from "@/app/_utils/date/date";
import {
  toOutcomePercents,
  toPredictedScore,
} from "@/app/_utils/stats/prediction";
import { OutcomeBar } from "@/app/(public)/predictions/[id]/_components/outcome-bar";

type Props = {
  prediction: PredictionDetail;
};

/** 対戦カード・勝率・予想スコア。スマホの最初の画面で攻略ポイントまで見えるよう、低く抑える */
export const Matchup = ({ prediction }: Props) => {
  const { opponent, game } = prediction;
  const percents = toOutcomePercents({
    win: prediction.winProbability,
    draw: prediction.drawProbability,
  });
  const score = toPredictedScore({
    team: prediction.teamRuns,
    opponent: prediction.opponentRuns,
  });
  const date = game?.event.date;
  const place = [game?.ground?.name, game?.groundCourt]
    .filter(Boolean)
    .join(" ");

  return (
    <div className="border-t-4 border-secondary bg-primary px-4 py-5 text-white">
      <h1 className="text-center text-sm font-bold">
        {date ? "試合予想" : "模擬戦"}
        {game?.event.status === "canceled" && "（試合は中止になりました）"}
        <span className="sr-only"> Albatross 対 {opponent.name}</span>
      </h1>
      {date && (
        <p className="mt-1 text-center text-xs text-white/80">
          {formatAsFullDate(date)} ({formatAsDayName(date)}){" "}
          {formatAsTime24(date)}
          {place && ` ${place}`}
        </p>
      )}

      <div className="mx-auto mt-4 grid max-w-md grid-cols-[1fr_auto_1fr] items-center gap-x-2">
        <div className="flex flex-col items-center gap-y-2">
          <Image
            src="/images/logo-initial.png"
            alt=""
            width={100}
            height={115}
            className="h-14 w-auto"
          />
          <p className="text-xs font-bold">Albatross</p>
        </div>
        <div className="text-center">
          <p className="text-xs text-white/80">予想スコア</p>
          <p className="font-(family-name:--font-roboto) text-5xl font-bold tracking-wider tabular-nums">
            {score.team}
            <span className="mx-1 text-3xl">-</span>
            {score.opponent}
          </p>
        </div>
        <div className="flex flex-col items-center gap-y-2">
          <InitialIcon name={opponent.name} size="xl" />
          <p className="text-center text-xs font-bold">{opponent.name}</p>
        </div>
      </div>

      <div className="mx-auto mt-4 max-w-md">
        <OutcomeBar percents={percents} />
        <p className="mt-2 text-center text-xs text-white/70">
          得点の幅: Albatross {prediction.teamRunsLow}〜
          {prediction.teamRunsHigh} 点 / 相手 {prediction.opponentRunsLow}〜
          {prediction.opponentRunsHigh} 点
        </p>
      </div>
    </div>
  );
};
