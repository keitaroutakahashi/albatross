import { ChevronRight, Trophy } from "lucide-react";
import { SectionGroup } from "@/app/_components/ui/section-group";
import { Sheen } from "@/app/_components/ui/sheen";
import { EventLink } from "@/app/_features/events/components/event-link";
import type { GameAchievement } from "@/app/_features/records/api/get-records";
import { formatMilestone } from "@/app/_features/records/utils/milestone-label";

const GameAchievements = ({
  eventId,
  date,
  opponentName,
  team,
  members,
}: GameAchievement) => (
  <li>
    <h3 className="border-b-2 border-primary text-sm font-bold">
      <EventLink
        eventId={eventId}
        className="group flex min-h-11 items-center justify-between gap-x-2 px-1 transition-colors hover:bg-gray-50"
      >
        <span>
          {date} vs {opponentName ?? "対戦相手未定"}
        </span>
        <ChevronRight
          aria-hidden
          className="size-4 shrink-0 text-gray-400 transition-transform group-hover:translate-x-0.5"
        />
      </EventLink>
    </h3>
    <ul>
      {team.map((milestone) => (
        <li
          key={milestone.stat}
          className="relative mt-2 flex items-center gap-x-3 overflow-hidden rounded-xl bg-linear-to-r from-amber-200 via-amber-300 to-amber-500 px-4 py-2 text-primary"
        >
          <Sheen />
          <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-primary text-amber-300">
            <Trophy aria-hidden className="size-4" />
          </span>
          <span className="font-black">
            チーム{formatMilestone(milestone)}を達成！
          </span>
        </li>
      ))}
      {members.map(({ member, milestone }) => (
        <li
          key={`${member.id}-${milestone.stat}`}
          className="flex items-baseline gap-x-2 border-b border-gray-200 px-1 py-2 text-sm"
        >
          <span className="w-7 shrink-0 text-center text-xs font-bold text-gray-500">
            {member.uniformNumber}
          </span>
          <span className="min-w-0 flex-1 truncate font-bold">
            {member.name}
          </span>
          <span className="whitespace-nowrap">
            {formatMilestone(milestone)}
          </span>
        </li>
      ))}
    </ul>
  </li>
);

type Props = {
  achievements: GameAchievement[];
};

export const Achievements = ({ achievements }: Props) => (
  <SectionGroup title="達成した記録">
    {achievements.length === 0 ? (
      <p className="text-sm text-gray-500">まだ達成した記録はありません</p>
    ) : (
      <ul className="flex flex-col gap-y-6">
        {achievements.map((achievement) => (
          <GameAchievements key={achievement.eventId} {...achievement} />
        ))}
      </ul>
    )}
  </SectionGroup>
);
