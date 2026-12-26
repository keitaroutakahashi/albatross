import { SectionGroup } from "@/app/_components/ui/section-group";
import { SubSectionGroup } from "@/app/_components/ui/sub-section-group";
import type { GameDetail } from "@/app/_features/games/api/get-games";
import { MvpList } from "@/app/(public)/events/[id]/_components/game/mvp-list";

type Props = {
  game: GameDetail;
};

/** 終了した試合の振り返り（MVP・戦評・AI の評価点）。入力のある項目だけを出す */
export const GameHighlights = ({ game }: Props) => {
  const summary = game.summary?.trim();
  const goodPoints = game.aiGoodPoints?.trim();

  if (game.mvps.length === 0 && !summary && !goodPoints) {
    return null;
  }

  return (
    <SectionGroup title="ハイライト">
      {game.mvps.length > 0 && (
        <SubSectionGroup title="MVP">
          <MvpList mvps={game.mvps} />
        </SubSectionGroup>
      )}
      {summary && (
        <SubSectionGroup title="戦評">
          <p className="whitespace-pre-wrap text-sm">{summary}</p>
        </SubSectionGroup>
      )}
      {goodPoints && (
        <SubSectionGroup title="評価点（AI）">
          <p className="whitespace-pre-line text-sm">{goodPoints}</p>
        </SubSectionGroup>
      )}
    </SectionGroup>
  );
};
