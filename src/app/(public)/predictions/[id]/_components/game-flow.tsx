import { SectionGroup } from "@/app/_components/ui/section-group";
import type { PredictionDetail } from "@/app/_features/predictions/api/get-predictions";

type Props = {
  opponentName: string;
  innings: PredictionDetail["innings"];
  scenario: string;
};

export const GameFlow = ({ opponentName, innings, scenario }: Props) => {
  const rows = [
    { name: "Albatross", runs: innings.map((inning) => inning.team) },
    { name: opponentName, runs: innings.map((inning) => inning.opponent) },
  ];

  return (
    <SectionGroup title="予想展開">
      <div className="overflow-x-auto">
        <table className="w-full text-center text-sm">
          <thead>
            <tr className="bg-gray-100 text-xs">
              <th scope="col" className="p-2">
                <span className="sr-only">チーム</span>
              </th>
              {innings.map((_, i) => (
                // biome-ignore lint/suspicious/noArrayIndexKey: 並びの順がイニングの番号になる
                <th key={i} scope="col" className="p-2 font-normal">
                  {i + 1}
                </th>
              ))}
              <th scope="col" className="p-2">
                計
              </th>
            </tr>
          </thead>
          <tbody className="tabular-nums">
            {rows.map(({ name, runs }) => (
              <tr key={name} className="border-b border-gray-200">
                <th
                  scope="row"
                  className="max-w-28 truncate p-2 text-left text-xs"
                >
                  {name}
                </th>
                {runs.map((value, i) => (
                  // biome-ignore lint/suspicious/noArrayIndexKey: 並びの順がイニングの番号になる
                  <td key={i} className="p-2">
                    {value}
                  </td>
                ))}
                <td className="p-2 font-bold">
                  {runs.reduce((total, value) => total + value, 0)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="whitespace-pre-line text-sm">{scenario}</p>
    </SectionGroup>
  );
};
