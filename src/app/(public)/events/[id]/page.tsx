import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { cache } from "react";
import {
  getEventType,
  getPractice,
} from "@/app/_features/events/api/get-events";
import { getGame } from "@/app/_features/games/api/get-games";
import {
  toGameShare,
  toPracticeShare,
} from "@/app/_features/share/event-share";
import { Root as GameRoot } from "@/app/(public)/events/[id]/_components/game/root";
import { Root as PracticeRoot } from "@/app/(public)/events/[id]/_components/practice/root";

type Props = {
  params: Promise<{ id: string }>;
};

// generateMetadata とページで同じデータを使うため、リクエスト内で使い回す
const getCachedEventType = cache(getEventType);
const getCachedGame = cache(getGame);
const getCachedPractice = cache(getPractice);

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const eventId = Number.parseInt((await params).id, 10);
  const event = Number.isNaN(eventId)
    ? null
    : await getCachedEventType(eventId);

  if (!event) {
    return {};
  }

  const share =
    event.type === "game"
      ? await getCachedGame(eventId).then((game) => game && toGameShare(game))
      : await getCachedPractice(eventId).then(
          (practice) => practice && toPracticeShare(practice),
        );

  return share ? { title: share.title, description: share.description } : {};
}

export default async function Page({ params }: Props) {
  const { id } = await params;
  const eventId = Number.parseInt(id, 10);

  if (Number.isNaN(eventId)) {
    notFound();
  }

  const event = await getCachedEventType(eventId);

  if (!event) {
    notFound();
  }

  if (event.type === "game") {
    const game = await getCachedGame(eventId);

    if (!game) {
      notFound();
    }

    return <GameRoot game={game} />;
  }

  const practice = await getCachedPractice(eventId);

  if (!practice) {
    notFound();
  }

  return <PracticeRoot practice={practice} />;
}
