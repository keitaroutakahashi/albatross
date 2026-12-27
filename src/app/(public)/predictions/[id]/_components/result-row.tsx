import type { ReactNode } from "react";
import type { GameResult } from "@/generated/prisma/enums";

const resultMarks: Record<GameResult, { mark: string; label: string }> = {
  win: { mark: "○", label: "勝ち" },
  lose: { mark: "●", label: "負け" },
  draw: { mark: "△", label: "引き分け" },
};

type Props = {
  date: string;
  result: GameResult | null;
  runsFor: number;
  runsAgainst: number;
  children: ReactNode;
};

export const ResultRow = ({
  date,
  result,
  runsFor,
  runsAgainst,
  children,
}: Props) => {
  return (
    <li className="flex items-center gap-x-3 border-b border-gray-200 py-2.5 text-sm">
      <span className="text-xs text-gray-500 tabular-nums">{date}</span>
      {result && (
        <span
          role="img"
          aria-label={resultMarks[result].label}
          className="font-bold"
        >
          {resultMarks[result].mark}
        </span>
      )}
      <span className="w-12 text-center font-(family-name:--font-roboto) font-bold tabular-nums">
        {runsFor}-{runsAgainst}
      </span>
      <span className="min-w-0 flex-1 truncate">{children}</span>
    </li>
  );
};
