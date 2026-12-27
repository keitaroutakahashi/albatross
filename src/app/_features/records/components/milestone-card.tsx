import type { ReactNode } from "react";
import {
  formatAmount,
  formatMilestone,
} from "@/app/_features/records/utils/milestone-label";
import type {
  RecordStat,
  UpcomingMilestone,
} from "@/app/_utils/stats/milestones";

type Props = {
  milestone: UpcomingMilestone<RecordStat>;
  children?: ReactNode;
};

/** 次の節目までの残りと進み具合。リスト（ul）の中に置く */
export const MilestoneCard = ({ milestone, children }: Props) => {
  const { stat, target, current, remaining } = milestone;
  const { value, unit } = formatAmount(stat, remaining);

  return (
    <li className="flex-1 rounded-lg border border-gray-200 bg-white p-3">
      {children}
      <p className="flex items-baseline justify-between gap-x-2 text-sm">
        <span className="font-bold">
          {formatMilestone({ stat, target })}まで
        </span>
        <span className="whitespace-nowrap">
          あと <span className="text-xl font-bold tabular-nums">{value}</span>{" "}
          {unit}
        </span>
      </p>
      <span
        aria-hidden
        className="mt-2 block h-2 overflow-hidden rounded-full bg-gray-200"
      >
        <span
          className="block h-full rounded-full bg-secondary"
          style={{ width: `${(current / target) * 100}%` }}
        />
      </span>
    </li>
  );
};
