import type { RecordsResult } from "@/app/_features/records/api/get-records";
import { ProgressBar } from "@/app/_features/records/components/progress-bar";
import { Remaining } from "@/app/_features/records/components/remaining";
import { formatTarget } from "@/app/_features/records/utils/milestone-label";
import { SectionSubtitle } from "@/app/(public)/events/[id]/_components/game/section-sub-title";
import { MemberLink } from "@/app/(public)/records/_components/member-link";

type Props = {
  closeGrand: RecordsResult["grand"]["close"];
};

export const CloseGrandRecords = ({ closeGrand }: Props) => (
  <section>
    <SectionSubtitle as="h2" text="大記録まであと少し" />
    <ul className="flex flex-col gap-y-2">
      {closeGrand.map(({ member, milestone }) => (
        <li key={`${member.id}-${milestone.stat}`}>
          <MemberLink
            memberId={member.id}
            className="block rounded-lg bg-primary px-4 py-3 text-white transition-colors hover:bg-primary/90"
          >
            <span className="flex items-center justify-between gap-x-3">
              <span className="min-w-0">
                <span className="block truncate text-sm font-bold">
                  {member.name}
                </span>
                <span className="block text-xs">
                  {formatTarget(milestone)}まで
                </span>
              </span>
              <span className="text-sm font-bold text-amber-300">
                <Remaining
                  milestone={milestone}
                  valueClassName="text-3xl font-black"
                />
              </span>
            </span>
            <ProgressBar
              milestone={milestone}
              className="mt-2 h-1 bg-white/20"
              barClassName="bg-amber-300"
            />
          </MemberLink>
        </li>
      ))}
    </ul>
  </section>
);
