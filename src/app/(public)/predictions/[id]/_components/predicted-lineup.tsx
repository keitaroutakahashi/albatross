import Link from "next/link";
import { SectionGroup } from "@/app/_components/ui/section-group";
import { positionLabel } from "@/app/_constants/labels";
import type { Lineup } from "@/app/_features/predictions/schemas/prediction";

type Props = {
  lineup: Lineup;
  isScheduled: boolean;
};

export const PredictedLineup = ({ lineup, isScheduled }: Props) => {
  return (
    <SectionGroup title="予想に使ったオーダー">
      <div>
        <ol className="rounded bg-gray-50 p-4">
          {lineup.map((entry) => (
            <li
              key={entry.memberId}
              className="flex items-center border-b border-gray-300 py-2 text-sm last:border-b-0"
            >
              <span className="w-8 text-center font-bold text-primary">
                {entry.order}
              </span>
              <span className="w-10 text-center text-gray-600">
                {entry.position ? positionLabel[entry.position] : ""}
              </span>
              {entry.isGuest ? (
                <span className="pl-3">{entry.name}</span>
              ) : (
                <Link
                  href={`/members/${entry.memberId}`}
                  className="pl-3 underline underline-offset-2"
                >
                  {entry.name}
                </Link>
              )}
              {entry.uniformNumber && (
                <span className="pl-2 text-xs text-gray-500">
                  #{entry.uniformNumber}
                </span>
              )}
            </li>
          ))}
        </ol>
        <p className="mt-2 text-xs text-gray-500">
          {isScheduled
            ? "予想を作った時点のオーダーです。当日に変わることがあります"
            : "直近の試合のオーダーです"}
        </p>
      </div>
    </SectionGroup>
  );
};
