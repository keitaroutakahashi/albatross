import Image from "next/image";
import { formatRate } from "@/app/_utils/stats/rate";
import type { TeamRecord } from "@/app/_utils/stats/team-record";

type Props = {
  season: number;
  record: TeamRecord;
};

const CONFETTI_COLORS = [
  "bg-amber-300",
  "bg-white",
  "bg-rose-400",
  "bg-sky-400",
];

/** 紙吹雪の位置とタイミング。描画のたびに変わらないよう、番号から決める */
const CONFETTI = Array.from({ length: 24 }, (_, i) => ({
  left: `${(i * 37) % 100}%`,
  animationDelay: `${-((i * 13) % 60) / 10}s`,
  color: CONFETTI_COLORS[i % CONFETTI_COLORS.length],
}));

export const SeasonHero = ({ season, record }: Props) => {
  const results = [
    { label: "WIN", value: record.wins },
    { label: "LOSE", value: record.losses },
    { label: "DRAW", value: record.draws },
  ];
  const totals = [
    { label: "勝率", value: formatRate(record.winningPercentage) },
    { label: "得点", value: record.runsScored },
    { label: "失点", value: record.runsAllowed },
  ];

  return (
    <div className="relative overflow-hidden bg-primary text-white">
      <Image
        src="/images/home/hero-01.jpg"
        alt=""
        fill
        priority
        sizes="(max-width: 768px) 100vw, 768px"
        className="object-cover"
      />
      <div className="absolute inset-0 bg-linear-to-b from-primary/40 via-primary/80 to-primary" />
      {CONFETTI.map((c) => (
        <span
          key={`${c.left}-${c.animationDelay}`}
          aria-hidden
          style={{ left: c.left, animationDelay: c.animationDelay }}
          className={`absolute -top-3 h-3 w-1.5 animate-confetti motion-reduce:hidden ${c.color}`}
        />
      ))}

      <div className="relative px-4 pt-14 pb-8 text-center">
        <p className="bg-linear-to-b from-amber-100 via-amber-300 to-secondary bg-clip-text font-(family-name:--font-roboto) text-8xl font-black leading-none tracking-wider text-transparent drop-shadow-lg">
          {season}
        </p>
        <h1 className="mt-2 font-(family-name:--font-roboto) text-2xl font-black tracking-[0.3em]">
          SEASON REVIEW
        </h1>
        <p className="mt-1 text-xs font-bold text-white/70">
          {season}年度シーズンまとめ
        </p>

        <dl className="mt-8 grid grid-cols-3 gap-2">
          {results.map((r) => (
            <div key={r.label} className="flex flex-col-reverse">
              <dt className="font-(family-name:--font-roboto) text-xs font-bold tracking-widest text-amber-200">
                {r.label}
              </dt>
              <dd className="font-(family-name:--font-roboto) text-6xl font-black tabular-nums">
                {r.value}
              </dd>
            </div>
          ))}
        </dl>

        <dl className="mt-6 grid grid-cols-3 gap-2">
          {totals.map((t) => (
            <div
              key={t.label}
              className="rounded-lg border border-amber-200/30 bg-white/10 py-2 backdrop-blur-sm"
            >
              <dt className="text-xxs font-bold text-white/70">{t.label}</dt>
              <dd className="font-(family-name:--font-roboto) text-xl font-bold tabular-nums">
                {t.value}
              </dd>
            </div>
          ))}
        </dl>
      </div>
    </div>
  );
};
