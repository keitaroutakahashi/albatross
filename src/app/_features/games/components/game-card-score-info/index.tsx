import type { GameWithRelations } from "@/app/_features/games/api/get-games";
import { getGameTotals } from "@/app/_utils/stats/game-score";

type Props = {
  game: GameWithRelations;
};

const getResultBadge = (result: GameWithRelations["result"]) => {
  switch (result) {
    case "win":
      return { text: "勝", className: "bg-secondary" };
    case "lose":
      return { text: "負", className: "bg-primary" };
    case "draw":
      return { text: "分", className: "bg-gray-400" };
    default:
      return { text: "", className: "" };
  }
};

export const GameCardScoreInfo = ({ game }: Props) => {
  const resultBadge = getResultBadge(game.result);
  const totals = getGameTotals(game);
  // チーム表示（GameCardBody）と左右の並びを揃える
  const isFirstBatting = game.isFirstBatting ?? true;

  return (
    <div className="flex flex-col items-center justify-center gap-y-2 @content:gap-y-3">
      <p className="text-xs @content:text-sm font-bold text-center">
        {[game.ground?.name, game.groundCourt].filter(Boolean).join(" ")}
      </p>

      {game.event.status !== "scheduled" && (
        <>
          <div className="">
            {game.event.status !== "canceled" && (
              <span className="text-3xl font-bold">
                {isFirstBatting ? totals?.team : totals?.opponent}
              </span>
            )}
            <span className="text-2xl font-bold mx-2">-</span>
            {game.event.status !== "canceled" && (
              <span className="text-3xl font-bold">
                {isFirstBatting ? totals?.opponent : totals?.team}
              </span>
            )}
          </div>

          <div className="flex items-center">
            {game.event.status === "canceled" ? (
              <div className="flex flex-col items-center gap-y-1">
                <span className="text-xs font-bold text-gray-500">中止</span>
                {game.event.cancelReason && (
                  <span className="text-xs text-gray-500">
                    {game.event.cancelReason}
                  </span>
                )}
              </div>
            ) : (
              <span
                className={`${resultBadge.className} text-white text-xs rounded size-5 font-bold flex items-center justify-center`}
              >
                {resultBadge.text}
              </span>
            )}
          </div>
        </>
      )}
    </div>
  );
};
