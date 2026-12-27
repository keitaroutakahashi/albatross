import { ChevronRight } from "lucide-react";
import Link from "next/link";
import type { PredictionListItem } from "@/app/_features/predictions/api/get-predictions";
import {
  formatAsDayName,
  formatAsYYYYMMDDWithDot,
} from "@/app/_utils/date/date";
import {
  toOutcomePercents,
  toPredictedScore,
} from "@/app/_utils/stats/prediction";

type Props = {
  prediction: PredictionListItem;
};

export const PredictionItem = ({ prediction }: Props) => {
  const { win } = toOutcomePercents({
    win: prediction.winProbability,
    draw: prediction.drawProbability,
  });
  const score = toPredictedScore({
    team: prediction.teamRuns,
    opponent: prediction.opponentRuns,
  });
  const event = prediction.game?.event;

  return (
    <Link
      href={`/predictions/${prediction.id}`}
      className="group flex items-center gap-x-4 rounded-lg border border-gray-200 p-4 transition-colors hover:bg-gray-50"
    >
      <div className="min-w-0 flex-1">
        <p className="text-xs text-gray-500">
          {event
            ? `${formatAsYYYYMMDDWithDot(event.date)} (${formatAsDayName(event.date)})${event.status === "canceled" ? " 中止" : ""}`
            : `模擬戦（${formatAsYYYYMMDDWithDot(prediction.updatedAt)} 作成）`}
        </p>
        <p className="mt-1 truncate font-bold">vs {prediction.opponent.name}</p>
      </div>
      <dl className="flex gap-x-4 text-center">
        <div>
          <dt className="text-xs text-gray-500">勝率</dt>
          <dd className="font-(family-name:--font-roboto) text-lg font-bold text-primary">
            {win}%
          </dd>
        </div>
        <div>
          <dt className="text-xs text-gray-500">予想</dt>
          <dd className="font-(family-name:--font-roboto) text-lg font-bold">
            {score.team}-{score.opponent}
          </dd>
        </div>
      </dl>
      <ChevronRight
        aria-hidden
        className="size-4 text-gray-400 transition-transform group-hover:translate-x-0.5"
      />
    </Link>
  );
};
