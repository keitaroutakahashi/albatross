import { SectionGroup } from "@/app/_components/ui/section-group";
import { EventLink } from "@/app/_features/events/components/event-link";
import type { HeadToHeadGame } from "@/app/_features/predictions/api/get-predictions";
import { formatAsYYYYMMDDWithDot } from "@/app/_utils/date/date";
import { getGameTotals } from "@/app/_utils/stats/game-score";
import { ResultRow } from "@/app/(public)/predictions/[id]/_components/result-row";

type Props = {
  games: HeadToHeadGame[];
};

export const HeadToHead = ({ games }: Props) => {
  const rows = games.flatMap((game) => {
    const totals = getGameTotals(game);
    return totals ? [{ game, totals }] : [];
  });

  return (
    <SectionGroup title="直接対決">
      {rows.length === 0 ? (
        <p className="text-sm text-gray-500">過去の対戦の記録がありません</p>
      ) : (
        <ul>
          {rows.map(({ game, totals }) => (
            <ResultRow
              key={game.id}
              date={formatAsYYYYMMDDWithDot(game.event.date).replaceAll(
                ".",
                "/",
              )}
              result={game.result}
              runsFor={totals.team}
              runsAgainst={totals.opponent}
            >
              <EventLink
                eventId={game.eventId}
                className="underline underline-offset-2"
              >
                試合の詳細
              </EventLink>
            </ResultRow>
          ))}
        </ul>
      )}
    </SectionGroup>
  );
};
