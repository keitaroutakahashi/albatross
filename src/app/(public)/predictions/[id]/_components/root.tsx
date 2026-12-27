import { ShareButton } from "@/app/_components/ui/line-share-button";
import { EventLink } from "@/app/_features/events/components/event-link";
import {
  getHeadToHead,
  type PredictionDetail,
} from "@/app/_features/predictions/api/get-predictions";
import { formatAsYYYYMMDDWithDot } from "@/app/_utils/date/date";
import { GameFlow } from "@/app/(public)/predictions/[id]/_components/game-flow";
import { HeadToHead } from "@/app/(public)/predictions/[id]/_components/head-to-head";
import { KeyPlayers } from "@/app/(public)/predictions/[id]/_components/key-players";
import { KeyPoints } from "@/app/(public)/predictions/[id]/_components/key-points";
import { Matchup } from "@/app/(public)/predictions/[id]/_components/matchup";
import { OpponentRecentGames } from "@/app/(public)/predictions/[id]/_components/opponent-recent-games";
import { PredictedLineup } from "@/app/(public)/predictions/[id]/_components/predicted-lineup";
import { TeamComparison } from "@/app/(public)/predictions/[id]/_components/team-comparison";

type Props = {
  prediction: PredictionDetail;
};

export const Root = async ({ prediction }: Props) => {
  const { id, opponent, game, basis } = prediction;
  const headToHead = await getHeadToHead(opponent.id, game?.event.date ?? null);

  return (
    <div>
      <Matchup prediction={prediction} />
      <div className="flex flex-col gap-y-10 px-3 py-6">
        <KeyPoints keyPoints={prediction.keyPoints} />
        <TeamComparison opponentName={opponent.name} basis={basis} />
        <OpponentRecentGames games={basis.opponentRecentGames} />
        <KeyPlayers keyPlayers={prediction.keyPlayers} />
        <GameFlow
          opponentName={opponent.name}
          innings={prediction.innings}
          scenario={prediction.scenario}
        />
        <HeadToHead games={headToHead} />
        <PredictedLineup lineup={prediction.lineup} isScheduled={!!game} />

        <div className="flex flex-col items-center gap-y-4">
          <ShareButton path={`/predictions/${id}`} label="LINE で共有" />
          {game && (
            <EventLink
              eventId={game.eventId}
              className="text-sm font-semibold underline underline-offset-2 hover:opacity-70"
            >
              試合の詳細を見る
            </EventLink>
          )}
          <p className="text-xs text-gray-500">
            勝率と予想スコアは、東京スカイツリーグの過去 3
            年の得点・失点から計算しています（
            {formatAsYYYYMMDDWithDot(basis.asOf)} 時点の成績）。得点の幅は、10
            回に 8 回ほどが収まる範囲です。文章とイニング別の予想は AI
            が作りました。
          </p>
        </div>
      </div>
    </div>
  );
};
