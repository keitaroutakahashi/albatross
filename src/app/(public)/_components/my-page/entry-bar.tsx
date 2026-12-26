import { ChevronRight, UserRound } from "lucide-react";
import { DrawerTrigger } from "@/app/_components/shadcn/drawer";

export const EntryBar = () => (
  <DrawerTrigger className="group flex min-h-11 w-full items-center gap-x-3 border-b border-gray-200 bg-gray-50 px-4 py-3 text-left transition-colors hover:bg-gray-100 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-primary">
    <UserRound aria-hidden className="size-5 shrink-0 text-secondary" />
    <span className="min-w-0 flex-1 text-sm font-bold">
      自分の成績をトップに表示
    </span>
    <span className="flex items-center text-xs font-bold whitespace-nowrap text-gray-600">
      名前を選ぶ
      <ChevronRight
        aria-hidden
        className="size-4 transition-transform group-hover:translate-x-0.5"
      />
    </span>
  </DrawerTrigger>
);
