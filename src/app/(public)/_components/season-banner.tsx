import { ChevronRight, Trophy } from "lucide-react";
import Link from "next/link";
import { Sheen } from "@/app/_components/ui/sheen";
import { SEASON_REVIEW_PAGES } from "@/app/_constants/season-review";
import { getSeasonGames } from "@/app/_features/season-review/api/get-season-review";
import { getCurrentSeason } from "@/app/_utils/date/date";
import { isOffSeason } from "@/app/_utils/season";
import { summarizeTeamRecord } from "@/app/_utils/stats/team-record";

/** オフの期間に、今シーズンの戦績とまとめへの導線を出す */
export const SeasonBanner = async () => {
  if (!isOffSeason(new Date())) {
    return null;
  }

  const season = Number(getCurrentSeason());
  const page = SEASON_REVIEW_PAGES.find((p) => p.season === season);
  if (!page) {
    return null;
  }

  const record = summarizeTeamRecord(await getSeasonGames(season));

  if (record.games === 0) {
    return null;
  }

  return (
    <Link
      href={page.path}
      className="group relative flex items-center gap-x-3 overflow-hidden bg-linear-to-r from-amber-200 via-amber-300 to-amber-500 px-4 py-4 text-primary"
    >
      <Sheen />
      <span className="flex size-12 shrink-0 items-center justify-center rounded-full bg-primary text-amber-300">
        <Trophy aria-hidden className="size-6" />
      </span>
      <div className="min-w-0 flex-1">
        <p className="font-(family-name:--font-roboto) text-sm font-black tracking-widest">
          {season} SEASON REVIEW
        </p>
        <p className="text-lg font-black tabular-nums">
          {record.wins}勝 {record.losses}敗 {record.draws}分
        </p>
      </div>
      <p className="flex items-center text-xs font-black whitespace-nowrap">
        まとめを見る
        <ChevronRight
          aria-hidden
          className="size-4 transition-transform group-hover:translate-x-0.5"
        />
      </p>
    </Link>
  );
};
