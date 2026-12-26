import {
  formatAsDayName,
  formatAsFullDate,
  formatAsMDWithColon,
  formatAsMMDDWithDot,
  formatAsTime24,
  formatAsYYYYMMDDWithDot,
} from "@/app/_utils/date/date";
import { getGameTotals } from "@/app/_utils/stats/game-score";
import type {
  EventStatus,
  GameResult,
  GameType,
} from "@/generated/prisma/enums";

type ShareEvent = {
  date: Date;
  status: EventStatus;
  cancelReason: string | null;
};

type Place = {
  ground: { name: string } | null;
  groundCourt: string | null;
};

type ShareGame = Place & {
  event: ShareEvent;
  gameType: GameType;
  league: { name: string } | null;
  opponent: { name: string } | null;
  teamScore: number | null;
  opponentScore: number | null;
  teamForfeitedRuns: number | null;
  opponentForfeitedRuns: number | null;
  result: GameResult | null;
  mvps: { participant: { member: { name: string } } }[];
};

export type GameShareImage =
  | {
      status: "completed";
      headline: string;
      opponent: string;
      ground: string;
      score: string | null;
      result: GameResult | null;
      mvp: string | null;
    }
  | {
      status: "scheduled" | "canceled";
      date: string;
      time: string;
      opponent: string;
      ground: string;
      cancelReason: string | null;
    };

const resultText: Record<GameResult, string> = {
  win: "勝ち",
  lose: "負け",
  draw: "引き分け",
};

const toGroundName = ({ ground, groundCourt }: Place) =>
  [ground?.name, groundCourt].filter(Boolean).join(" ");

const toFullDate = (date: Date) =>
  `${formatAsFullDate(date)}(${formatAsDayName(date)})`;

// 画像の幅に収まるように、多いときは人数にまとめる
const toMvpText = (mvps: ShareGame["mvps"]) => {
  const names = mvps.map((mvp) => mvp.participant.member.name);
  if (names.length === 0) {
    return null;
  }
  return names.length > 3
    ? `${names.slice(0, 2).join("・")} ほか${names.length - 2}名`
    : names.join("・");
};

/** 試合の共有情報（ページのタイトル・説明と、共有画像の中身） */
export const toGameShare = (game: ShareGame) => {
  const { date, status, cancelReason } = game.event;
  const opponent = game.opponent?.name ?? "未定";
  const ground = toGroundName(game);
  const league =
    game.league?.name ?? (game.gameType === "practice" ? "練習試合" : "");
  const matchup = [
    league,
    game.opponent ? `${game.opponent.name}戦` : "対戦相手未定",
  ]
    .filter(Boolean)
    .join(" ");
  const title = `${formatAsMDWithColon(date)} vs ${opponent}`;

  if (status !== "completed") {
    const canceled = status === "canceled";
    const image: GameShareImage = {
      status,
      date: `${formatAsMMDDWithDot(date)} (${formatAsDayName(date)})`,
      time: formatAsTime24(date),
      opponent,
      ground,
      cancelReason: canceled ? cancelReason : null,
    };
    const reason = cancelReason ? `（${cancelReason}）` : "";

    return {
      title: `${title}（${canceled ? "中止" : "予定"}）`,
      description: canceled
        ? `${toFullDate(date)} ${matchup}は中止${reason}`
        : `${toFullDate(date)} ${formatAsTime24(date)} 開始 ${matchup}。${ground}`,
      image,
    };
  }

  const totals = getGameTotals(game);
  const outcome = totals
    ? [
        `${totals.team}-${totals.opponent}`,
        game.result && `で${resultText[game.result]}`,
      ]
        .filter(Boolean)
        .join(" ")
    : "の試合結果";

  const image: GameShareImage = {
    status,
    headline: [
      `${formatAsYYYYMMDDWithDot(date)} (${formatAsDayName(date)})`,
      league,
    ]
      .filter(Boolean)
      .join("　"),
    opponent,
    ground,
    score: totals && `${totals.team} - ${totals.opponent}`,
    result: totals && game.result,
    mvp: toMvpText(game.mvps),
  };

  return {
    title: totals ? `${title} ${totals.team}-${totals.opponent}` : title,
    description: `${toFullDate(date)} ${matchup}${totals ? " " : ""}${outcome}。${ground}`,
    image,
  };
};

/** 練習の共有情報（ページのタイトル・説明） */
export const toPracticeShare = (practice: Place & { event: ShareEvent }) => {
  const { date, status } = practice.event;
  const canceled = status === "canceled";
  const title = `${formatAsMDWithColon(date)} 練習`;

  return {
    title: canceled ? `${title}（中止）` : title,
    description: canceled
      ? `${toFullDate(date)}の練習は中止`
      : `${toFullDate(date)} ${formatAsTime24(date)} 開始の練習。${toGroundName(practice)}`,
  };
};
