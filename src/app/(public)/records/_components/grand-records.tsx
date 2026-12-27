import { SubSectionGroup } from "@/app/_components/ui/sub-section-group";
import type { RecordsResult } from "@/app/_features/records/api/get-records";
import { AchievementBand } from "@/app/_features/records/components/achievement-band";
import { ProgressBar } from "@/app/_features/records/components/progress-bar";
import { Remaining } from "@/app/_features/records/components/remaining";
import {
  formatMilestone,
  formatTarget,
} from "@/app/_features/records/utils/milestone-label";
import { MemberLink } from "@/app/(public)/records/_components/member-link";

type ChallengeRowProps = {
  /** 目標と通算が同じ選手 */
  players: RecordsResult["grand"]["challengers"][number]["players"];
};

const ChallengeRow = ({ players }: ChallengeRowProps) => {
  const [{ milestone }] = players;

  return (
    <div className="px-1 pb-2 md:px-2">
      <div className="flex min-h-11 items-center gap-x-3 text-sm">
        <p className="w-22 shrink-0 font-bold">{formatTarget(milestone)}</p>
        <p className="flex min-w-0 flex-1 flex-wrap gap-x-2 font-bold">
          {players.map(({ member }) => (
            <MemberLink
              key={member.id}
              memberId={member.id}
              className="inline-flex min-h-11 min-w-11 items-center underline underline-offset-4"
            >
              {member.name}
            </MemberLink>
          ))}
        </p>
        <Remaining milestone={milestone} valueClassName="text-lg" />
      </div>
      <ProgressBar milestone={milestone} className="h-1.5" />
    </div>
  );
};

type Props = {
  grand: RecordsResult["grand"];
};

export const GrandRecords = ({ grand: { achieved, challengers } }: Props) => (
  <>
    <p className="text-xs text-gray-500">
      安打・打点・盗塁・奪三振・投球回・試合出場は 50
      ごと、二塁打・本塁打・勝利は 10 ごと
    </p>
    {challengers.length > 0 && (
      <SubSectionGroup title="いちばん近い選手">
        <ul>
          {challengers.map(({ stat, players }) => (
            <li key={stat} className="border-b border-gray-200">
              {/* 48 本と 98 本のように、残りが同じでも目標が違う選手は、段を分ける */}
              {[
                ...Map.groupBy(players, (p) => p.milestone.target).entries(),
              ].map(([target, group]) => (
                <ChallengeRow key={target} players={group} />
              ))}
            </li>
          ))}
        </ul>
      </SubSectionGroup>
    )}
    {achieved.length > 0 && (
      <SubSectionGroup title="達成した大記録">
        <ul className="flex flex-col gap-y-2">
          {achieved.map(
            ({ member, milestone, eventId, date, opponentName }) => (
              <li key={`${member.id}-${milestone.stat}-${milestone.target}`}>
                <AchievementBand
                  eventId={eventId}
                  date={date}
                  opponentName={opponentName}
                >
                  <span className="block text-sm font-bold">{member.name}</span>
                  <span className="block font-black">
                    {formatMilestone(milestone)}を達成！
                  </span>
                </AchievementBand>
              </li>
            ),
          )}
        </ul>
      </SubSectionGroup>
    )}
    {achieved.length === 0 && challengers.length === 0 && (
      <p className="text-sm text-gray-500">まだ記録がありません</p>
    )}
  </>
);
