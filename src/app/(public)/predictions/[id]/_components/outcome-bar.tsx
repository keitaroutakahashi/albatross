type Props = {
  percents: { win: number; draw: number; lose: number };
};

/** 勝ち・引き分け・負けの確率。色だけに頼らず、数字も並べる */
export const OutcomeBar = ({ percents }: Props) => {
  const segments = [
    { label: "勝ち", value: percents.win, color: "bg-secondary" },
    { label: "引き分け", value: percents.draw, color: "bg-white/50" },
    { label: "負け", value: percents.lose, color: "bg-white/20" },
  ];

  return (
    <div>
      <div aria-hidden className="flex h-3 gap-x-0.5 overflow-hidden rounded">
        {segments.map(({ label, value, color }) => (
          <div key={label} className={color} style={{ width: `${value}%` }} />
        ))}
      </div>
      <dl className="mt-2 grid grid-cols-3">
        {segments.map(({ label, value }) => (
          <div
            key={label}
            className="flex items-baseline justify-center gap-x-1.5 first:justify-start last:justify-end"
          >
            <dt className="text-xs text-white/80">{label}</dt>
            <dd className="font-(family-name:--font-roboto) text-xl font-bold tabular-nums">
              {value}%
            </dd>
          </div>
        ))}
      </dl>
    </div>
  );
};
