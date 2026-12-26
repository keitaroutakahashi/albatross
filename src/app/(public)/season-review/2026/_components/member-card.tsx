import { Crown, Medal } from "lucide-react";
import Link from "next/link";
import { ShareButton } from "@/app/_components/ui/line-share-button";
import type { MemberReview, StatItem } from "@/app/_utils/stats/season-review";
import { cn } from "@/lib/utils";

/** 順位ごとの色（金・銀・銅） */
const RANK_CLASS: Record<number, string> = {
  1: "bg-linear-to-r from-amber-200 to-amber-400 text-primary",
  2: "bg-linear-to-r from-slate-200 to-slate-300 text-primary",
  3: "bg-linear-to-r from-orange-200 to-orange-300 text-primary",
};

const StatGrid = ({ title, items }: { title: string; items: StatItem[] }) => (
  <div>
    <p className="text-xxs font-bold tracking-widest text-secondary">{title}</p>
    <dl className="mt-1 grid grid-cols-5 divide-x divide-gray-200 rounded-lg bg-gray-50 py-2 text-center">
      {items.map((item) => (
        <div key={item.label}>
          <dt className="text-xxs text-gray-500">{item.label}</dt>
          <dd className="font-(family-name:--font-roboto) text-lg font-bold tabular-nums">
            {item.value}
          </dd>
        </div>
      ))}
    </dl>
  </div>
);

type Props = {
  member: MemberReview;
  path: string;
};

export const MemberCard = ({ member, path }: Props) => (
  <li
    id={`member-${member.memberId}`}
    // 表彰の名前から移動したときに focus を受ける
    tabIndex={-1}
    className="scroll-mt-20 overflow-hidden rounded-xl bg-white shadow-md outline-none ring-1 ring-gray-200 target:ring-4 target:ring-amber-400 focus:ring-4 focus:ring-amber-400"
  >
    <div className="relative overflow-hidden border-b-4 border-secondary bg-linear-to-br from-primary via-primary to-indigo-800 px-4 py-4 text-white">
      <span
        aria-hidden
        className="absolute -right-1 -bottom-5 font-(family-name:--font-roboto) text-8xl font-black italic text-white/10"
      >
        {member.uniformNumber}
      </span>
      <div className="relative">
        <p className="font-(family-name:--font-roboto) text-xs font-bold tracking-widest text-amber-200">
          No. {member.uniformNumber ?? "-"}
        </p>
        <Link
          href={`/members/${member.memberId}`}
          className="text-2xl font-black underline-offset-4 hover:underline"
        >
          {member.name}
        </Link>
        {member.awards.length > 0 && (
          <ul className="mt-2 flex flex-wrap gap-1.5">
            {member.awards.map((title) => (
              <li
                key={title}
                className="flex items-center gap-1 rounded-full bg-linear-to-r from-amber-200 to-amber-400 px-2 py-0.5 text-xxs font-black text-primary"
              >
                <Crown aria-hidden className="size-3" />
                {title}
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>

    <div className="flex flex-col gap-y-3 p-4">
      <ul className="flex flex-wrap gap-1.5">
        {member.highlights.map((h) => (
          <li
            key={h.text}
            className={cn(
              "flex items-center gap-1 rounded-full px-3 py-1 text-xs font-bold",
              h.rank ? RANK_CLASS[h.rank] : "bg-gray-100",
            )}
          >
            {h.rank && <Medal aria-hidden className="size-3.5" />}
            {h.text}
            {h.rank && <span className="text-xxs">チーム {h.rank} 位</span>}
          </li>
        ))}
      </ul>

      {member.batting && <StatGrid title="BATTING" items={member.batting} />}
      {member.pitching && <StatGrid title="PITCHING" items={member.pitching} />}

      <div className="flex justify-end">
        <ShareButton path={`${path}#member-${member.memberId}`} label="共有" />
      </div>
    </div>
  </li>
);
