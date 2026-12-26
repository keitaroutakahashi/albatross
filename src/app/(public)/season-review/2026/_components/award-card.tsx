import {
  Award as AwardIcon,
  CalendarCheck,
  Crown,
  Flame,
  type LucideIcon,
  Shield,
  Star,
  Target,
  Trophy,
  Zap,
} from "lucide-react";
import { Sheen } from "@/app/_components/ui/sheen";
import type { Award } from "@/app/_utils/stats/season-review";
import { JumpToMemberButton } from "@/app/(public)/season-review/2026/_components/jump-to-member-button";
import { cn } from "@/lib/utils";

const ICONS: Record<string, LucideIcon> = {
  首位打者: Crown,
  打点王: Target,
  本塁打王: Flame,
  盗塁王: Zap,
  最優秀防御率: Shield,
  最多勝: Trophy,
  奪三振王: Flame,
  "最多 MVP": Star,
  皆勤賞: CalendarCheck,
};

type Props = {
  award: Award;
  /** 振り返りのカードがある選手。名前からカードへ移動できる */
  cardMemberIds: Set<number>;
};

export const AwardCard = ({ award, cardMemberIds }: Props) => {
  const Icon = ICONS[award.title] ?? AwardIcon;

  return (
    <li
      className={cn(
        "relative overflow-hidden rounded-xl bg-linear-to-br from-amber-100 via-amber-300 to-amber-500 px-3 py-5 text-center text-primary shadow-lg shadow-amber-500/20",
        // 同率が多い表彰は、名前が読めるように 2 列分を使う
        award.winners.length > 2 && "col-span-2",
      )}
    >
      <Sheen />
      <span className="mx-auto flex size-11 items-center justify-center rounded-full bg-primary text-amber-300">
        <Icon aria-hidden className="size-6" />
      </span>
      <p className="mt-2 text-xs font-black tracking-widest">{award.title}</p>
      <p className="mt-1 text-xl font-black">
        {award.winners.map((w, i) => (
          <span key={w.memberId} className="inline-block">
            {i > 0 && "・"}
            {cardMemberIds.has(w.memberId) ? (
              <JumpToMemberButton memberId={w.memberId} name={w.name} />
            ) : (
              w.name
            )}
          </span>
        ))}
      </p>
      <p className="mt-1 font-(family-name:--font-roboto) text-sm font-bold">
        {award.value}
      </p>
    </li>
  );
};
