import { ShareButton } from "@/app/_components/ui/line-share-button";
import type {
  ReachPlayer,
  RecordsResult,
} from "@/app/_features/records/api/get-records";
import { Remaining } from "@/app/_features/records/components/remaining";
import {
  formatAmountText,
  formatMilestone,
  formatTarget,
} from "@/app/_features/records/utils/milestone-label";
import type { UpcomingMilestone } from "@/app/_utils/stats/milestones";
import { SectionSubtitle } from "@/app/(public)/events/[id]/_components/game/section-sub-title";
import { MemberLink } from "@/app/(public)/records/_components/member-link";

const ReachCard = ({ member, milestones, playsNextGame }: ReachPlayer) => (
  <li>
    <MemberLink
      memberId={member.id}
      className="flex h-full flex-col gap-y-1 rounded-lg border border-gray-200 bg-white p-3 transition-colors hover:bg-gray-50"
    >
      <p className="flex items-baseline gap-x-1.5 text-sm font-bold">
        <span className="shrink-0 text-xs text-gray-600">
          {member.uniformNumber}
        </span>
        <span className="min-w-0 flex-1 truncate">{member.name}</span>
        {playsNextGame && (
          <span className="shrink-0 text-xxs font-normal text-gray-600">
            次の試合
          </span>
        )}
      </p>
      {milestones.map((milestone) => (
        <p
          key={milestone.stat}
          className="flex flex-wrap items-baseline gap-x-1.5 text-xs"
        >
          <span className="whitespace-nowrap">
            {formatTarget(milestone)}まで
          </span>
          <Remaining milestone={milestone} valueClassName="text-base" />
        </p>
      ))}
    </MemberLink>
  </li>
);

const formatRemaining = (milestone: UpcomingMilestone): string =>
  `${formatMilestone(milestone)}まであと ${formatAmountText(milestone.stat, milestone.remaining)}`;

const formatShareText = ({ players, closeGrand }: Props): string => {
  const grandLines =
    closeGrand.length > 0
      ? [
          "大記録まであと少し",
          ...closeGrand.map(
            ({ member, milestone }) =>
              `${member.name} ${formatRemaining(milestone)}`,
          ),
          "",
        ]
      : [];
  const reachLines = [
    `リーチの ${players.length} 人`,
    ...players.map(
      ({ member, milestones }) =>
        `${member.name} ${milestones.map(formatRemaining).join("、")}`,
    ),
  ];

  return `🏆 ${[...grandLines, ...reachLines].join("\n")}`;
};

type Props = {
  players: ReachPlayer[];
  /** 共有する文章の先頭に入れる、もうすぐ届く大記録 */
  closeGrand: RecordsResult["grand"]["close"];
};

export const ReachPlayers = ({ players, closeGrand }: Props) => (
  <section>
    <div className="flex items-center gap-x-2">
      <SectionSubtitle text="リーチ" />
      <span className="flex-1 text-sm text-gray-600">{players.length} 人</span>
      <ShareButton
        path="/records"
        label="LINE で共有"
        text={formatShareText({ players, closeGrand })}
        className="h-11"
      />
    </div>
    <ul className="grid grid-cols-2 gap-2 pt-3 md:grid-cols-3 md:gap-3">
      {players.map((player) => (
        <ReachCard key={player.member.id} {...player} />
      ))}
    </ul>
  </section>
);
