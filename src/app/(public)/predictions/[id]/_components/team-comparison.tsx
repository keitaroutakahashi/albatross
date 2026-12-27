import { SectionGroup } from "@/app/_components/ui/section-group";
import type {
  Basis,
  TeamBasis,
} from "@/app/_features/predictions/schemas/prediction";
import { formatPercent, formatRate } from "@/app/_utils/stats/rate";
import { cn } from "@/lib/utils";

type Props = {
  opponentName: string;
  basis: Basis;
};

type Row = {
  label: string;
  better: "higher" | "lower";
  valueOf: (team: TeamBasis) => number | null;
  format: (value: number | null) => string;
};

const formatAverage = (value: number | null) => value?.toFixed(1) ?? "-";

const ROWS: Row[] = [
  {
    label: "平均得点",
    better: "higher",
    valueOf: (team) => team.runsForAverage,
    format: formatAverage,
  },
  {
    label: "平均失点",
    better: "lower",
    valueOf: (team) => team.runsAgainstAverage,
    format: formatAverage,
  },
  {
    label: "打率",
    better: "higher",
    valueOf: (team) => team.battingAverage,
    format: formatRate,
  },
  {
    label: "四死球を選ぶ割合",
    better: "higher",
    valueOf: (team) => team.walkRate,
    format: formatPercent,
  },
  {
    label: "四死球を与える割合",
    better: "lower",
    valueOf: (team) => team.walksAllowedRate,
    format: formatPercent,
  },
  {
    label: "盗塁（1 試合）",
    better: "higher",
    valueOf: (team) => team.stolenBasesPerGame,
    format: formatAverage,
  },
];

const formatRecord = ({ wins, losses, draws }: TeamBasis) =>
  `${wins}勝${losses}敗${draws}分`;

const isBetter = (row: Row, value: number | null, other: number | null) =>
  value !== null &&
  other !== null &&
  (row.better === "higher" ? value > other : value < other);

export const TeamComparison = ({ opponentName, basis }: Props) => {
  const { team, opponent, season } = basis;

  return (
    <SectionGroup title="チーム比較">
      <div>
        <table className="w-full table-fixed text-center text-sm">
          <thead>
            <tr className="border-b border-gray-300 text-xs">
              <th scope="col" className="w-[30%] p-2">
                Albatross
              </th>
              <th scope="col" className="p-2">
                <span className="sr-only">項目</span>
              </th>
              <th scope="col" className="w-[30%] p-2">
                {opponentName}
              </th>
            </tr>
          </thead>
          <tbody className="tabular-nums">
            <tr className="border-b border-gray-200">
              <td className="p-2">{formatRecord(team)}</td>
              <th scope="row" className="p-2 text-xs font-normal text-gray-500">
                成績
              </th>
              <td className="p-2">{formatRecord(opponent)}</td>
            </tr>
            {ROWS.map((row) => {
              const teamValue = row.valueOf(team);
              const opponentValue = row.valueOf(opponent);
              return (
                <tr key={row.label} className="border-b border-gray-200">
                  <td
                    className={cn("p-2", {
                      "font-bold text-secondary": isBetter(
                        row,
                        teamValue,
                        opponentValue,
                      ),
                    })}
                  >
                    {row.format(teamValue)}
                  </td>
                  <th
                    scope="row"
                    className="p-2 text-xs font-normal text-gray-500"
                  >
                    {row.label}
                  </th>
                  <td
                    className={cn("p-2", {
                      "font-bold text-secondary": isBetter(
                        row,
                        opponentValue,
                        teamValue,
                      ),
                    })}
                  >
                    {row.format(opponentValue)}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
        <p className="mt-2 text-xs text-gray-500">
          {season}
          年の東京スカイツリーグの成績。太字は良い方。打率・四死球・盗塁はカップ戦を含む
        </p>
      </div>
    </SectionGroup>
  );
};
