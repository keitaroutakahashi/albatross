import { ChevronRight, Trophy } from "lucide-react";
import type { ReactNode } from "react";
import { Sheen } from "@/app/_components/ui/sheen";
import { EventLink } from "@/app/_features/events/components/event-link";

type Props = {
  eventId: number;
  /** 表示用に整形した開催日 */
  date: string;
  opponentName: string | null;
  children: ReactNode;
};

export const AchievementBand = ({
  eventId,
  date,
  opponentName,
  children,
}: Props) => (
  <EventLink
    eventId={eventId}
    className="group relative flex items-center gap-x-3 overflow-hidden rounded-xl bg-linear-to-r from-amber-200 via-amber-300 to-amber-500 px-4 py-3 text-primary"
  >
    <Sheen />
    <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-primary text-amber-300">
      <Trophy aria-hidden className="size-5" />
    </span>
    <span className="min-w-0 flex-1">
      {children}
      <span className="mt-0.5 block text-xs font-medium">
        {date} vs {opponentName ?? "対戦相手未定"}
      </span>
    </span>
    <ChevronRight
      aria-hidden
      className="size-4 shrink-0 transition-transform group-hover:translate-x-0.5"
    />
  </EventLink>
);
