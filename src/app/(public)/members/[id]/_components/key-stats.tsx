import { useId } from "react";
import type { MemberStatsResult } from "@/app/_features/members/api/get-member-stats";
import { formatEra } from "@/app/_utils/stats/era";
import { formatInnings } from "@/app/_utils/stats/innings";
import { formatRate } from "@/app/_utils/stats/rate";
import { formatWhip } from "@/app/_utils/stats/whip";

type KeyStat = { label: string; value: string | number };

type KeyStatCardProps = {
  title: string;
  primary: KeyStat[];
  secondary: KeyStat[];
};

const KeyStatCard = ({ title, primary, secondary }: KeyStatCardProps) => {
  const titleId = useId();

  return (
    <section
      aria-labelledby={titleId}
      className="overflow-hidden rounded-lg border border-gray-200 bg-white text-center md:flex-1"
    >
      <h3 id={titleId} className="pt-3 text-sm font-bold">
        {title}
      </h3>
      <dl className="grid grid-cols-3 px-1 pt-2 pb-3">
        {primary.map(({ label, value }) => (
          <div key={label}>
            <dt className="text-xs text-gray-500">{label}</dt>
            <dd className="font-(family-name:--font-roboto) text-3xl font-bold tracking-tight text-primary tabular-nums">
              {value}
            </dd>
          </div>
        ))}
      </dl>
      <dl className="grid grid-cols-4 bg-gray-50 px-1 py-2">
        {secondary.map(({ label, value }) => (
          <div key={label}>
            <dt className="text-xs text-gray-500">{label}</dt>
            <dd className="font-(family-name:--font-roboto) text-lg font-bold tabular-nums">
              {value}
            </dd>
          </div>
        ))}
      </dl>
    </section>
  );
};

type Props = {
  stats: MemberStatsResult;
};

export const KeyStats = ({ stats }: Props) => {
  const { batting, pitching, stolenBases } = stats;
  // 代走だけの選手は、打席がなくても盗塁が付く
  const hasBatting = batting.plateAppearances > 0 || stolenBases > 0;

  if (!hasBatting && !pitching) {
    return (
      <p className="text-sm text-gray-500">打撃・投手の記録がありません</p>
    );
  }

  return (
    <div className="flex flex-col gap-3 md:flex-row">
      {hasBatting && (
        <KeyStatCard
          title="打撃"
          primary={[
            { label: "打率", value: formatRate(batting.average) },
            { label: "OPS", value: formatRate(batting.ops) },
            { label: "打点", value: batting.rbi },
          ]}
          secondary={[
            { label: "出塁率", value: formatRate(batting.onBasePercentage) },
            { label: "安打", value: batting.hits },
            { label: "本塁打", value: batting.homeRuns },
            { label: "盗塁", value: stolenBases },
          ]}
        />
      )}
      {pitching && (
        <KeyStatCard
          title="投手"
          primary={[
            { label: "防御率", value: formatEra(pitching.era) },
            { label: "WHIP", value: formatWhip(pitching.whip) },
            { label: "奪三振", value: pitching.strikeouts },
          ]}
          secondary={[
            { label: "登板", value: pitching.games },
            { label: "勝", value: pitching.wins },
            { label: "敗", value: pitching.losses },
            { label: "投球回", value: formatInnings(pitching.outs) },
          ]}
        />
      )}
    </div>
  );
};
