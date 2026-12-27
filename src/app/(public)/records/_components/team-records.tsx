import { SectionGroup } from "@/app/_components/ui/section-group";
import type { RecordsResult } from "@/app/_features/records/api/get-records";
import { MilestoneCard } from "@/app/_features/records/components/milestone-card";
import {
  formatAmount,
  STAT_LABEL,
} from "@/app/_features/records/utils/milestone-label";

type Props = {
  milestones: RecordsResult["team"];
};

export const TeamRecords = ({ milestones }: Props) => (
  <SectionGroup title="チームの記録">
    <ul className="grid gap-3 md:grid-cols-3">
      {milestones.map((milestone) => {
        const { stat, current } = milestone;
        const { value, unit } = formatAmount(stat, current);

        return (
          <MilestoneCard key={stat} milestone={milestone}>
            <p className="text-sm font-bold text-gray-600">
              {STAT_LABEL[stat].name}
            </p>
            <p className="mb-2 font-bold">
              <span className="font-(family-name:--font-roboto) text-5xl font-black text-primary tabular-nums">
                {value}
              </span>{" "}
              {unit}
            </p>
          </MilestoneCard>
        );
      })}
    </ul>
  </SectionGroup>
);
