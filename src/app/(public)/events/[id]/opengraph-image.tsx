import { notFound } from "next/navigation";
import { getEventType } from "@/app/_features/events/api/get-events";
import { getGame } from "@/app/_features/games/api/get-games";
import { toGameShare } from "@/app/_features/share/event-share";
import { renderCommonImage } from "@/app/_features/share/image/common-image";
import { renderGameImage } from "@/app/_features/share/image/game-image";
import { SHARE_IMAGE_SIZE } from "@/app/_features/share/image/render";

export const alt = "試合・練習の情報";
export const size = SHARE_IMAGE_SIZE;
export const contentType = "image/png";

type Props = {
  params: Promise<{ id: string }>;
};

export default async function Image({ params }: Props) {
  const eventId = Number.parseInt((await params).id, 10);
  const event = Number.isNaN(eventId) ? null : await getEventType(eventId);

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
