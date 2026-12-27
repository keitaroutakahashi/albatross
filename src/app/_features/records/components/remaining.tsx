import { formatAmount } from "@/app/_features/records/utils/milestone-label";
import type {
  RecordStat,
  UpcomingMilestone,
} from "@/app/_utils/stats/milestones";
import { cn } from "@/lib/utils";

type Props = {
  milestone: UpcomingMilestone<RecordStat>;
  valueClassName?: string;
};

export const Remaining = ({ milestone, valueClassName }: Props) => {
  const { value, unit } = formatAmount(milestone.stat, milestone.remaining);

  return (
    <span className="whitespace-nowrap">
      あと{" "}
      <span className={cn("font-bold tabular-nums", valueClassName)}>
        {value}
      </span>{" "}
      {unit}
    </span>
  );
};
