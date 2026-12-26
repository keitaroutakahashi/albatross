import type { MyStatsResult } from "@/app/_features/members/api/get-my-stats";
import { formatSeason } from "@/app/_utils/season";
import { formatEra } from "@/app/_utils/stats/era";
import { formatInnings } from "@/app/_utils/stats/innings";
import { formatRate } from "@/app/_utils/stats/rate";
import { cn } from "@/lib/utils";

type NumberListProps = {
  items: { label: string; value: string | number }[];
  className?: string;
  valueClassName: string;
};

const NumberList = ({ items, className, valueClassName }: NumberListProps) => (
  <dl className={cn("mt-4 grid grid-cols-4", className)}>
    {items.map(({ label, value }) => (
      <div key={label} className="flex flex-col-reverse items-center">
        <dt className="text-xs text-white/60">{label}</dt>
        <dd
          className={cn(
            "font-(family-name:--font-roboto) font-bold tabular-nums",
            valueClassName,
          )}
        >
          {value}
        </dd>
      </div>
    ))}
  </dl>
);

type Props = {
  stats: MyStatsResult;
};

export const SeasonNumbers = ({
  stats: { season, batting, stolenBases, pitching },
}: Props) => (
  <>
    <p className="mt-1 text-xs text-white/60">
      {formatSeason(season)} / 公式戦
    </p>
    <NumberList
      valueClassName="text-3xl"
      items={[
        { label: "打率", value: formatRate(batting.average) },
        { label: "本塁打", value: batting.homeRuns },
        { label: "打点", value: batting.rbi },
        { label: "盗塁", value: stolenBases },
      ]}
    />
    {pitching && (
      <NumberList
        className="border-t border-white/20 pt-4"
        valueClassName="text-2xl"
        items={[
          { label: "防御率", value: formatEra(pitching.era) },
          { label: "勝敗", value: `${pitching.wins}-${pitching.losses}` },
          { label: "投球回", value: formatInnings(pitching.outs) },
          { label: "奪三振", value: pitching.strikeouts },
        ]}
      />
    )}
  </>
);
