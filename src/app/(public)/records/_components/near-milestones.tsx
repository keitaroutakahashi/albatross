import Link from "next/link";
import { SectionGroup } from "@/app/_components/ui/section-group";
import type { NearMilestone } from "@/app/_features/records/api/get-records";
import {
  formatAmount,
  formatMilestone,
} from "@/app/_features/records/utils/milestone-label";

const NearMilestoneRow = ({ member, milestone }: NearMilestone) => {
  const { value, unit } = formatAmount(milestone.stat, milestone.remaining);

  return (
    <li className="border-b border-gray-200">
      {/* 選手ページは先読みでも DB を読むため、行の数だけリクエストが増えないように先読みしない */}
      <Link
        href={`/members/${member.id}`}
        prefetch={false}
        className="flex min-h-11 items-center gap-x-2 px-1 transition-colors hover:bg-gray-50 md:gap-x-4 md:px-2"
      >
        <span className="w-7 shrink-0 text-center text-xs font-bold text-gray-500">
          {member.uniformNumber}
        </span>
        <span className="min-w-0 flex-1 truncate text-sm font-bold">
          {member.name}
        </span>
        <span className="text-xs whitespace-nowrap md:text-sm">
          {formatMilestone(milestone)}
        </span>
        <span className="min-w-18 text-right text-xs whitespace-nowrap md:min-w-24 md:text-sm">
          あと <span className="text-lg font-bold tabular-nums">{value}</span>{" "}
          {unit}
        </span>
      </Link>
    </li>
  );
};

type Props = {
  milestones: NearMilestone[];
};

export const NearMilestones = ({ milestones }: Props) => (
  <SectionGroup title="もうすぐ達成">
    {milestones.length === 0 ? (
      <p className="text-sm text-gray-500">もうすぐ届く節目はありません</p>
    ) : (
      <ul>
        {milestones.map(({ member, milestone }) => (
          <NearMilestoneRow
            key={`${member.id}-${milestone.stat}`}
            member={member}
            milestone={milestone}
          />
        ))}
      </ul>
    )}
  </SectionGroup>
);
