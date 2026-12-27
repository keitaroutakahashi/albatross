import type { MilestonePlayer } from "@/app/_features/records/api/get-records";
import { Remaining } from "@/app/_features/records/components/remaining";
import { formatTarget } from "@/app/_features/records/utils/milestone-label";
import { SectionSubtitle } from "@/app/(public)/events/[id]/_components/game/section-sub-title";
import { MemberLink } from "@/app/(public)/records/_components/member-link";

const SoonPlayerRow = ({ member, milestones }: MilestonePlayer) => (
  <li className="border-b border-gray-200">
    <MemberLink
      memberId={member.id}
      className="flex min-h-11 items-center gap-x-2 px-1 py-2 transition-colors hover:bg-gray-50 md:gap-x-4 md:px-2"
    >
      <span className="w-7 shrink-0 text-center text-xs font-bold text-gray-500">
        {member.uniformNumber}
      </span>
      <span className="w-24 shrink-0 truncate text-sm font-bold md:w-40">
        {member.name}
      </span>
      <span className="flex min-w-0 flex-1 flex-wrap items-baseline gap-x-3 text-xs md:text-sm">
        {milestones.map((milestone) => (
          <span key={milestone.stat}>
            <span className="whitespace-nowrap">{formatTarget(milestone)}</span>{" "}
            <Remaining milestone={milestone} valueClassName="text-base" />{" "}
          </span>
        ))}
      </span>
    </MemberLink>
  </li>
);

type Props = {
  players: MilestonePlayer[];
};

export const SoonPlayers = ({ players }: Props) => (
  <section>
    <div className="flex items-center gap-x-2">
      <SectionSubtitle text="あと少し" />
      <span className="text-sm text-gray-600">{players.length} 人</span>
    </div>
    <ul>
      {players.map((player) => (
        <SoonPlayerRow key={player.member.id} {...player} />
      ))}
    </ul>
  </section>
);
