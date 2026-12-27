import type { RecordsResult } from "@/app/_features/records/api/get-records";
import { ProgressBar } from "@/app/_features/records/components/progress-bar";
import {
  formatAmount,
  formatTarget,
  STAT_LABEL,
} from "@/app/_features/records/utils/milestone-label";
import { SectionSubtitle } from "@/app/(public)/events/[id]/_components/game/section-sub-title";

type Props = {
  milestones: RecordsResult["team"];
};

export const TeamRecords = ({ milestones }: Props) => (
  <section>
    <SectionSubtitle as="h2" text="チームの記録" />
    <ul className="grid grid-cols-3 gap-2 md:gap-3">
      {milestones.map((milestone) => {
        const { stat, current, remaining } = milestone;
        const { value, unit } = formatAmount(stat, current);

        return (
          <li
            key={stat}
            className="rounded-lg border border-gray-200 bg-white px-1.5 py-2 text-xs md:p-3"
          >
            <p className="font-bold text-gray-600">{STAT_LABEL[stat].name}</p>
            <p className="font-bold whitespace-nowrap">
              <span className="font-(family-name:--font-roboto) text-3xl font-black text-primary tabular-nums md:text-4xl">
                {value}
              </span>{" "}
              {unit}
            </p>
            <ProgressBar milestone={milestone} className="my-1 h-1.5" />
            {/* 3 桁になると 1 行に入らないため、狭い幅では「あと」の前で必ず折り返す */}
            <p>
              <span className="block whitespace-nowrap md:inline">
                {formatTarget(milestone)}まで
              </span>
              <span className="block whitespace-nowrap md:inline">
                あと{" "}
                <span className="font-bold tabular-nums">
                  {formatAmount(stat, remaining).value}
                </span>
              </span>
            </p>
          </li>
        );
      })}
    </ul>
  </section>
);
