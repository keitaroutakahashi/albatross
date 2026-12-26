import { positionLabel } from "@/app/_constants/labels";
import type { GameDetail } from "@/app/_features/games/api/get-games";
import {
  formatAtBatResult,
  getResultColorClass,
} from "@/app/_features/games/utils/at-bat-result";
import { summarizeBatting } from "@/app/_utils/stats/batting-summary";
import { AtBatResultBadge } from "@/app/(public)/events/[id]/_components/game/at-bat-result-badge";

type Props = {
  batters: GameDetail["gameMembers"];
};

/** SP 用の打者成績。打席結果を横スクロールせずに読めるよう、選手ごとに並べる */
export const BatterResultList = ({ batters }: Props) => (
  <ul className="border-t border-gray-200">
    {batters.map((gm) => {
      const { atBats, hits, rbi } = summarizeBatting(gm.plateAppearances);

      return (
        <li key={gm.id} className="border-b border-gray-200 py-2.5">
          <div className="flex items-baseline gap-x-2">
            <span className="w-5 text-center text-xs text-gray-500">
              {gm.battingOrder}
            </span>
            <span className="w-7 text-xs text-gray-500">
              {gm.position ? positionLabel[gm.position] : ""}
            </span>
            <span className="min-w-0 flex-1 text-sm font-bold">
              {gm.member.name}
            </span>
            <span className="text-xs text-gray-600 tabular-nums">
              {atBats}打数{hits}安打
              {rbi > 0 && ` ${rbi}打点`}
              {gm.stolenBases > 0 && ` ${gm.stolenBases}盗塁`}
            </span>
          </div>
          {gm.plateAppearances.length > 0 && (
            <ol className="mt-1.5 flex flex-wrap gap-x-1.5 gap-y-2 pl-7">
              {gm.plateAppearances.map((pa) => (
                <li key={pa.atBatInGame} className="min-w-14 text-center">
                  <p className="mb-0.5 text-xxs text-gray-500">
                    {pa.inningNumber}回
                  </p>
                  <AtBatResultBadge
                    text={formatAtBatResult(pa.result, pa.direction)}
                    colorClass={getResultColorClass(pa.result)}
                    rbi={pa.rbi}
                    isScoringPosition={pa.isScoringPosition}
                  />
                </li>
              ))}
            </ol>
          )}
        </li>
      );
    })}
  </ul>
);
