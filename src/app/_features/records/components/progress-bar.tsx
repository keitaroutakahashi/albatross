import type {
  RecordStat,
  UpcomingMilestone,
} from "@/app/_utils/stats/milestones";
import { cn } from "@/lib/utils";

type Props = {
  milestone: UpcomingMilestone<RecordStat>;
  className?: string;
  barClassName?: string;
};

export const ProgressBar = ({
  milestone: { current, target },
  className,
  barClassName,
}: Props) => (
  <span
    aria-hidden
    className={cn(
      "block h-2 overflow-hidden rounded-full bg-gray-200",
      className,
    )}
  >
    <span
      className={cn("block h-full rounded-full bg-secondary", barClassName)}
      style={{ width: `${(current / target) * 100}%` }}
    />
  </span>
);
