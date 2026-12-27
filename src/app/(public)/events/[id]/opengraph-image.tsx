import { notFound } from "next/navigation";
import { getEventType } from "@/app/_features/events/api/get-events";
import { getGame } from "@/app/_features/games/api/get-games";
import { toGameShare } from "@/app/_features/share/event-share";
import { renderCommonImage } from "@/app/_features/share/image/common-image";
import { renderGameImage } from "@/app/_features/share/image/game-image";
import { SHARE_IMAGE_SIZE } from "@/app/_features/share/image/render";
import { parseId } from "@/app/_utils/id";

export const alt = "試合・練習の情報";
export const size = SHARE_IMAGE_SIZE;
export const contentType = "image/png";

type Props = {
  params: Promise<{ id: string }>;
};

export default async function Image({ params }: Props) {
  const eventId = parseId((await params).id);
  const event = await getEventType(eventId);

  if (!event) {
    notFound();
  }

  // 練習には共通の画像を使う
  if (event.type !== "game") {
    return renderCommonImage();
  }

  const game = await getGame(eventId);

  if (!game) {
    notFound();
  }

  return renderGameImage(toGameShare(game).image);
}
