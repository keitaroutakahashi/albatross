import { ChevronRight } from "lucide-react";
import { EventLink } from "@/app/_features/events/components/event-link";
import type { GameInfo } from "@/app/_features/records/api/get-records";

type Props = {
  game: GameInfo;
  label: string;
};

export const GameLink = ({
  game: { eventId, date, opponentName },
  label,
}: Props) => (
  <EventLink
    eventId={eventId}
    className="group flex min-h-11 items-center justify-between gap-x-2 px-1 text-sm font-bold transition-colors hover:bg-gray-50"
  >
    <span>
      <span className="text-xs text-amber-800">{label}</span> {date} vs{" "}
      {opponentName ?? "対戦相手未定"}
    </span>
    <ChevronRight
      aria-hidden
      className="size-4 shrink-0 text-gray-400 transition-transform group-hover:translate-x-0.5"
    />
  </EventLink>
);
