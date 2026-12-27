import type { RecordsResult } from "@/app/_features/records/api/get-records";
import { GameLink } from "@/app/(public)/records/_components/game-link";
import { ReachPlayers } from "@/app/(public)/records/_components/reach-players";
import { SoonPlayers } from "@/app/(public)/records/_components/soon-players";

type Props = Pick<RecordsResult, "nextGame" | "reach" | "soon"> & {
  closeGrand: RecordsResult["grand"]["close"];
};

export const NearMilestones = ({
  nextGame,
  reach,
  soon,
  closeGrand,
}: Props) => (
  <>
    {nextGame && <GameLink game={nextGame} label="次の試合" />}
    {reach.length > 0 && (
      <ReachPlayers players={reach} closeGrand={closeGrand} />
    )}
    {soon.length > 0 && <SoonPlayers players={soon} />}
    {reach.length === 0 && soon.length === 0 && (
      <p className="text-sm text-gray-500">もうすぐ届く節目はありません</p>
    )}
  </>
);
