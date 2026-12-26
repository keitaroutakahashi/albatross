import { ChevronDown } from "lucide-react";
import { EventLink } from "@/app/_features/events/components/event-link";
import type { MvpGameRow } from "@/app/_features/members/api/get-member-stats";

type Props = {
  rows: MvpGameRow[];
};

/** MVP を獲得した回数と、その試合 */
export const MvpGames = ({ rows }: Props) => {
  if (rows.length === 0) return null;

  return (
    <details className="group rounded-lg border border-gray-200 bg-white">
      <summary className="flex min-h-11 cursor-pointer items-center gap-2 rounded-lg px-3 text-sm focus-visible:outline-2 focus-visible:outline-primary [&::-webkit-details-marker]:hidden">
        <span className="font-bold">MVP</span>
        <span className="ml-auto">
          <span className="text-xl font-bold">{rows.length}</span> 回
        </span>
        <ChevronDown
          aria-hidden
          className="size-4 shrink-0 transition-transform group-open:rotate-180"
        />
      </summary>
      <ul className="divide-y border-t">
        {rows.map((row) => (
          <li key={row.eventId}>
            <EventLink
              eventId={row.eventId}
              className="block p-3 text-sm hover:opacity-70"
            >
              <span className="flex items-center justify-between gap-3">
                <span className="text-gray-500">{row.date}</span>
                <span className="font-medium">
                  {row.opponentName ?? "対戦相手未定"}
                </span>
              </span>
              {row.comment && (
                <span className="mt-1 block whitespace-pre-wrap text-gray-700">
                  {row.comment}
                </span>
              )}
            </EventLink>
          </li>
        ))}
      </ul>
    </details>
  );
};
