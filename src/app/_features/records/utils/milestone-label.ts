import { OUTS_PER_INNING } from "@/app/_utils/stats/innings";
import type {
  AchievedMilestone,
  RecordStat,
} from "@/app/_utils/stats/milestones";

type StatLabel = {
  /** 「初勝利」や見出しに使う呼び方 */
  name: string;
  /** 「通算 5 勝」のように、数に続ける呼び方。name と同じなら省く */
  countedName?: string;
  /** 残りを数えるときの単位 */
  unit: string;
};

export const STAT_LABEL: Record<RecordStat, StatLabel> = {
  hits: { name: "安打", unit: "本" },
  doubles: { name: "二塁打", unit: "本" },
  homeRuns: { name: "本塁打", unit: "本" },
  rbi: { name: "打点", unit: "打点" },
  stolenBases: { name: "盗塁", unit: "個" },
  wins: { name: "勝利", countedName: "勝", unit: "勝" },
  strikeouts: { name: "奪三振", unit: "個" },
  outs: { name: "投球回", unit: "回" },
  games: { name: "試合出場", unit: "試合" },
  runs: { name: "得点", unit: "点" },
};

/** 数と単位。数だけを大きく見せられるように分けて持つ */
type Amount = { value: string; unit: string };

/** 投球回の端数は 3 分の 1 単位なので、「3 回 2/3」のように分数で書く */
const formatOuts = (outs: number, unit: string): Amount => {
  const innings = Math.floor(outs / OUTS_PER_INNING);
  const rest = outs % OUTS_PER_INNING;

  if (rest === 0) return { value: String(innings), unit };

  const fraction = `${rest}/${OUTS_PER_INNING}`;

  return innings === 0
    ? { value: fraction, unit }
    : { value: String(innings), unit: `${unit} ${fraction}` };
};

/** 記録の数を、画面に出す数と単位に分ける。投球回はアウト数で受け取る */
export const formatAmount = (stat: RecordStat, amount: number): Amount => {
  const { unit } = STAT_LABEL[stat];

  return stat === "outs"
    ? formatOuts(amount, unit)
    : { value: String(amount), unit };
};

/** 「2 本」「2 回 2/3」のように、数と単位をつなげて書く */
export const formatAmountText = (stat: RecordStat, amount: number): string => {
  const { value, unit } = formatAmount(stat, amount);

  return `${value} ${unit}`;
};

/** 「20 安打」のように、通算を省いて短く書く */
export const formatTarget = ({
  stat,
  target,
}: AchievedMilestone<RecordStat>): string => {
  const { name, countedName = name } = STAT_LABEL[stat];

  return `${formatAmount(stat, target).value} ${countedName}`;
};

export const formatMilestone = (
  milestone: AchievedMilestone<RecordStat>,
): string =>
  milestone.target === 1
    ? `初${STAT_LABEL[milestone.stat].name}`
    : `通算 ${formatTarget(milestone)}`;
