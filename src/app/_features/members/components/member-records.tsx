import { ChevronRight, Flame, Trophy } from "lucide-react";
import { SectionGroup } from "@/app/_components/ui/section-group";
import { Sheen } from "@/app/_components/ui/sheen";
import { EventLink } from "@/app/_features/events/components/event-link";
import type { MemberRecordsResult } from "@/app/_features/members/api/get-member-records";
import type {
  AchievedMilestone,
  MilestoneStat,
  UpcomingMilestone,
} from "@/app/_utils/stats/milestones";
import type { StreakType } from "@/app/_utils/stats/streaks";

/** 記録の呼び方と、残りを数えるときの単位 */
const STAT_LABEL: Record<MilestoneStat, { name: string; unit: string }> = {
  hits: { name: "安打", unit: "本" },
  homeRuns: { name: "本塁打", unit: "本" },
  rbi: { name: "打点", unit: "打点" },
  stolenBases: { name: "盗塁", unit: "個" },
  strikeouts: { name: "奪三振", unit: "個" },
  games: { name: "試合出場", unit: "試合" },
};

const STREAK_LABEL: Record<StreakType, string> = {
  hit: "連続安打",
  onBase: "連続出塁",
};

const formatMilestone = ({
  stat,
  target,
}: Pick<AchievedMilestone, "stat" | "target">) =>
  target === 1
    ? `初${STAT_LABEL[stat].name}`
    : `通算 ${target} ${STAT_LABEL[stat].name}`;

const Achievement = ({
  milestones,
  eventId,
  date,
  opponentName,
}: NonNullable<MemberRecordsResult["achievement"]>) => (
  <EventLink
    eventId={eventId}
    className="group relative flex items-center gap-x-3 overflow-hidden rounded-xl bg-linear-to-r from-amber-200 via-amber-300 to-amber-500 px-4 py-3 text-primary"
  >
    <Sheen />
    <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-primary text-amber-300">
      <Trophy aria-hidden className="size-5" />
    </span>
    <span className="min-w-0 flex-1">
      {milestones.map((milestone) => (
        <span key={milestone.stat} className="block font-black">
          {formatMilestone(milestone)}を達成！
        </span>
      ))}
      <span className="mt-0.5 block text-xs font-medium">
        {date} vs {opponentName ?? "対戦相手未定"}
      </span>
    </span>
    <ChevronRight
      aria-hidden
      className="size-4 shrink-0 transition-transform group-hover:translate-x-0.5"
    />
  </EventLink>
);

const Upcoming = ({ stat, target, current, remaining }: UpcomingMilestone) => (
  <li className="flex-1 rounded-lg border border-gray-200 bg-white p-3">
    <p className="flex items-baseline justify-between gap-x-2 text-sm">
      <span className="font-bold">{formatMilestone({ stat, target })}まで</span>
      <span className="whitespace-nowrap">
        あと <span className="text-xl font-bold tabular-nums">{remaining}</span>{" "}
        {STAT_LABEL[stat].unit}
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

type Props = {
  records: MemberRecordsResult;
};

/** 達成した節目・継続中の連続記録・次の節目。出すものが無ければ何も表示しない */
export const MemberRecords = ({ records }: Props) => {
  const { achievement, streaks, upcoming } = records;

  if (!achievement && streaks.length === 0 && upcoming.length === 0) {
    return null;
  }

  return (
    <SectionGroup title="記録">
      <div className="flex flex-col gap-y-3">
        {achievement && <Achievement {...achievement} />}

        {streaks.length > 0 && (
          <ul className="flex flex-wrap gap-2">
            {streaks.map((streak) => (
              <li
                key={streak.type}
                className="flex items-center gap-x-1.5 rounded-full bg-orange-100 px-3 py-1.5 text-sm font-bold text-orange-900"
              >
                <Flame aria-hidden className="size-4 text-orange-600" />
                {streak.games} 試合{STREAK_LABEL[streak.type]}中
              </li>
            ))}
          </ul>
        )}

        {upcoming.length > 0 && (
          <ul className="flex flex-col gap-3 md:flex-row">
            {upcoming.map((milestone) => (
              <Upcoming key={milestone.stat} {...milestone} />
            ))}
          </ul>
        )}

        <p className="text-xs text-gray-500">公式戦（全年度）の通算</p>
      </div>
    </SectionGroup>
  );
};
