import { ShareButton } from "@/app/_components/ui/line-share-button";
import { EventLink } from "@/app/_features/events/components/event-link";
import { getSeasonReview } from "@/app/_features/season-review/api/get-season-review";
import { formatAsMMDDWithDot } from "@/app/_utils/date/date";
import { formatSeason } from "@/app/_utils/season";
import { MIN_ATTENDANCE_RATE } from "@/app/_utils/stats/season-review";
import { AwardCard } from "@/app/(public)/season-review/2026/_components/award-card";
import { MemberCard } from "@/app/(public)/season-review/2026/_components/member-card";
import { SeasonHero } from "@/app/(public)/season-review/2026/_components/season-hero";
import { SectionTitle } from "@/app/(public)/season-review/2026/_components/section-title";

const SEASON = 2026;

export const Root = async () => {
  const { record, memorableGames, awards, members } =
    await getSeasonReview(SEASON);
  const path = `/season-review/${SEASON}`;
  const cardMemberIds = new Set(members.map((m) => m.memberId));

  if (record.games === 0 && members.length === 0) {
    return (
      <main className="px-3 py-16 text-center text-sm text-gray-500">
        {formatSeason(SEASON)}の記録はまだありません
      </main>
    );
  }

  return (
    <main>
      <SeasonHero season={SEASON} record={record} />

      {memorableGames.length > 0 && (
        <section className="bg-primary px-3 pb-10">
          <ul className="flex flex-col gap-3">
            {memorableGames.map(({ label, game, score }) => (
              <li key={label}>
                <EventLink
                  eventId={game.eventId}
                  className="flex items-center justify-between gap-x-3 rounded-xl border border-amber-300/60 bg-linear-to-r from-white/15 to-white/5 px-4 py-3 text-white hover:from-white/25"
                >
                  <div>
                    <p className="text-xs font-black tracking-widest text-amber-300">
                      {label}
                    </p>
                    <p className="text-sm font-bold">
                      {formatAsMMDDWithDot(game.event.date)} vs{" "}
                      {game.opponent?.name ?? "未定"}
                    </p>
                  </div>
                  <p className="font-(family-name:--font-roboto) text-3xl font-black whitespace-nowrap tabular-nums">
                    {score.team}-{score.opponent}
                  </p>
                </EventLink>
              </li>
            ))}
          </ul>
        </section>
      )}

      {awards.length > 0 && (
        <section className="border-t-2 border-secondary bg-radial-[at_top] from-indigo-900 to-primary px-3 py-10">
          <SectionTitle title="AWARDS" subtitle="表彰" onDark />
          <ul className="mt-6 grid grid-cols-2 gap-3">
            {awards.map((award) => (
              <AwardCard
                key={award.title}
                award={award}
                cardMemberIds={cardMemberIds}
              />
            ))}
          </ul>
        </section>
      )}

      <div className="bg-linear-to-b from-amber-50 to-white px-3 py-10">
        {members.length > 0 && (
          <section>
            <SectionTitle title="PLAYERS" subtitle="メンバーの振り返り" />
            <ul className="mt-6 flex flex-col gap-5">
              {members.map((member) => (
                <MemberCard key={member.memberId} member={member} path={path} />
              ))}
            </ul>
          </section>
        )}

        <p className="mt-6 text-xs text-gray-500">
          振り返りは参加率 {MIN_ATTENDANCE_RATE * 100}%
          以上のメンバーが対象。戦績と打撃・投手の成績は公式戦（終了した試合）のもので、参加回数・参加率・皆勤賞は練習を、MVP
          は練習試合を含みます
        </p>

        <div className="mt-6 flex justify-center">
          <ShareButton path={path} label="まとめを LINE で共有" />
        </div>
      </div>
    </main>
  );
};
