import { gameResultLabel } from "@/app/_constants/labels";
import { EventLink } from "@/app/_features/events/components/event-link";
import type { RecentGame } from "@/app/_features/members/api/get-my-stats";
import { formatInningsPitched } from "@/app/_utils/stats/innings";
import type { GameResult } from "@/generated/prisma/enums";
import { cn } from "@/lib/utils";

const RESULT_CLASS: Record<GameResult, string> = {
  win: "bg-secondary text-white",
  lose: "bg-gray-200 text-gray-600",
  draw: "bg-gray-100 text-gray-600",
};

const formatBatting = ({ batting, stolenBases }: RecentGame) =>
  [
    batting.plateAppearances === 0
      ? "打席なし"
      : `${batting.atBats}打数${batting.hits}安打`,
    batting.homeRuns > 0 && `${batting.homeRuns}本塁打`,
    batting.rbi > 0 && `${batting.rbi}打点`,
    stolenBases > 0 && `${stolenBases}盗塁`,
  ]
    .filter(Boolean)
    .join(" ");

const formatPitching = ({
  inningsPitched,
  partialOuts,
  runs,
  strikeouts,
}: NonNullable<RecentGame["pitching"]>) =>
  `投手 ${formatInningsPitched(inningsPitched, partialOuts)}回 ${runs}失点 ${strikeouts}奪三振`;

const GameRow = (game: RecentGame) => (
  <li className="border-b border-gray-200">
    <EventLink
      eventId={game.eventId}
      className="flex items-center gap-x-3 px-2 py-3 transition-colors hover:bg-gray-50"
    >
      <span
        className={cn(
          "flex size-7 shrink-0 items-center justify-center rounded text-xs font-bold",
          game.result && RESULT_CLASS[game.result],
        )}
      >
        {game.result ? gameResultLabel[game.result] : "-"}
      </span>
      <span className="min-w-0 flex-1">
        <span className="block text-xs text-gray-500">
          {game.date} vs {game.opponentName ?? "対戦相手未定"}
        </span>
        <span className="block text-sm font-bold">{formatBatting(game)}</span>
        {game.pitching && (
          <span className="block text-xs text-gray-600">
            {formatPitching(game.pitching)}
          </span>
        )}
      </span>
      <span className="font-(family-name:--font-roboto) text-lg font-bold whitespace-nowrap tabular-nums">
        {game.score ? `${game.score.team}-${game.score.opponent}` : "-"}
      </span>
    </EventLink>
  </li>
);

type Props = {
  games: RecentGame[];
};

export const RecentGames = ({ games }: Props) =>
  games.length === 0 ? (
    <p className="text-center text-sm text-gray-500">
      公式戦の出場はまだありません
    </p>
  ) : (
    <div>
      <h3 className="mb-2 text-sm font-bold">直近 {games.length} 試合</h3>
      <ul className="border-t border-gray-200">
        {games.map((game) => (
          <GameRow key={game.eventId} {...game} />
        ))}
      </ul>
    </div>
  );
