import { ProgressBar } from "@/app/_features/records/components/progress-bar";
import { Remaining } from "@/app/_features/records/components/remaining";
import { formatMilestone } from "@/app/_features/records/utils/milestone-label";
import type {
  RecordStat,
  UpcomingMilestone,
} from "@/app/_utils/stats/milestones";

type Props = {
  milestone: UpcomingMilestone<RecordStat>;
};

/** 次の節目までの残りと進み具合。リスト（ul）の中に置く */
export const MilestoneCard = ({ milestone }: Props) => (
  <li className="flex-1 rounded-lg border border-gray-200 bg-white p-3">
    <p className="flex items-baseline justify-between gap-x-2 text-sm">
      <span className="font-bold">{formatMilestone(milestone)}まで</span>
      <Remaining milestone={milestone} valueClassName="text-xl" />
    </p>
    <ProgressBar milestone={milestone} className="mt-2" />
  </li>
);
