import { SectionGroup } from "@/app/_components/ui/section-group";
import type { Basis } from "@/app/_features/predictions/schemas/prediction";
import { calcGameResult } from "@/app/_utils/stats/game-result";
import { ResultRow } from "@/app/(public)/predictions/[id]/_components/result-row";

type Props = {
  games: Basis["opponentRecentGames"];
};

export const OpponentRecentGames = ({ games }: Props) => {
  return (
    <SectionGroup title="相手の直近の試合">
      {games.length === 0 ? (
        <p className="text-sm text-gray-500">過去 3 年の試合がありません</p>
      ) : (
        <ul>
          {games.map((game) => (
            <ResultRow
              key={`${game.date}-${game.opponent}`}
              date={game.date.replaceAll("-", "/")}
              result={calcGameResult(game.runsFor, game.runsAgainst)}
              runsFor={game.runsFor}
              runsAgainst={game.runsAgainst}
            >
              vs {game.opponent}
            </ResultRow>
          ))}
        </ul>
      )}
    </SectionGroup>
  );
};
