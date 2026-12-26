import { rankMemberStats } from "@/app/_features/members/utils/ranking";
import { calculateAttendanceRate } from "@/app/_utils/stats/attendance";
import { formatInnings } from "@/app/_utils/stats/innings";
import { formatRate } from "@/app/_utils/stats/rate";

type Member = {
  memberId: number;
  name: string;
  uniformNumber: string | null;
};

export type SeasonBatting = Member & {
  games: number;
  atBats: number;
  hits: number;
  homeRuns: number;
  rbi: number;
  stolenBases: number;
  walks: number;
  average: number | null;
  isQualified: boolean;
};

export type SeasonPitching = Member & {
  games: number;
  outs: number;
  wins: number;
  losses: number;
  strikeouts: number;
  era: number | null;
  isQualified: boolean;
};

export type SeasonContribution = Member & {
  attendedCount: number;
  mvpCount: number;
};

export type SeasonRows = {
  batting: SeasonBatting[];
  pitching: SeasonPitching[];
  contribution: SeasonContribution[];
  /** 開催済みのイベント数（試合・練習） */
  eventCount: number;
};

export type Award = {
  title: string;
  value: string;
  winners: Member[];
};

/** 値が最も良い選手（同率は全員）を選ぶ。対象外の選手は呼び出し側で除いておく */
const toAward = <T extends Member>(
  title: string,
  rows: T[],
  getValue: (row: T) => number,
  format: (value: number) => string,
  order: "asc" | "desc" = "desc",
): Award[] => {
  const winners = rankMemberStats(rows, getValue, order).filter(
    (r) => r.rank === 1,
  );

  return winners.length > 0
    ? [{ title, value: format(winners[0].value), winners }]
    : [];
};

/** 表彰の一覧。該当者がいない項目は含めない */
export const buildAwards = ({
  batting,
  pitching,
  contribution,
  eventCount,
}: SeasonRows): Award[] => {
  const fullAttendance = contribution.filter(
    (r) => eventCount > 0 && r.attendedCount === eventCount,
  );

  return [
    ...toAward(
      "首位打者",
      batting.filter((r) => r.isQualified && r.hits > 0),
      (r) => r.average ?? 0,
      (v) => formatRate(v),
    ),
    ...toAward(
      "打点王",
      batting.filter((r) => r.rbi > 0),
      (r) => r.rbi,
      (v) => `${v} 打点`,
    ),
    ...toAward(
      "本塁打王",
      batting.filter((r) => r.homeRuns > 0),
      (r) => r.homeRuns,
      (v) => `${v} 本`,
    ),
    ...toAward(
      "盗塁王",
      batting.filter((r) => r.stolenBases > 0),
      (r) => r.stolenBases,
      (v) => `${v} 盗塁`,
    ),
    ...toAward(
      "最優秀防御率",
      pitching.filter((r) => r.isQualified && r.era !== null),
      (r) => r.era ?? 0,
      (v) => v.toFixed(2),
      "asc",
    ),
    ...toAward(
      "最多勝",
      pitching.filter((r) => r.wins > 0),
      (r) => r.wins,
      (v) => `${v} 勝`,
    ),
    ...toAward(
      "奪三振王",
      pitching.filter((r) => r.strikeouts > 0),
      (r) => r.strikeouts,
      (v) => `${v} 奪三振`,
    ),
    ...toAward(
      "最多 MVP",
      contribution.filter((r) => r.mvpCount > 0),
      (r) => r.mvpCount,
      (v) => `${v} 回`,
    ),
    ...(fullAttendance.length > 0
      ? [
          {
            title: "皆勤賞",
            value: `全 ${eventCount} 回参加`,
            winners: rankMemberStats(fullAttendance, () => 0),
          },
        ]
      : []),
  ];
};

export type StatItem = { label: string; value: string };

export type Highlight = {
  text: string;
  /** チーム内の順位。上位（3 位まで）でなければ null */
  rank: number | null;
};

export type MemberReview = Member & {
  /** 打撃成績（打席がなければ null） */
  batting: StatItem[] | null;
  /** 投手成績（登板がなければ null） */
  pitching: StatItem[] | null;
  /** 獲得した表彰 */
  awards: string[];
  /** 見どころ。振り返りの対象には必ず 1 つ以上ある */
  highlights: Highlight[];
};

/** 振り返りを作るのに必要な参加率 */
export const MIN_ATTENDANCE_RATE = 0.3;

/** 見どころとして出す件数 */
const HIGHLIGHT_COUNT = 3;

/** この順位までは、チーム内の順位を添える */
const SHOWN_RANK = 3;

/**
 * 参加率が MIN_ATTENDANCE_RATE 以上の選手ごとの振り返り。
 * 見どころは、チーム内の順位が高い記録から選ぶ。順位が同じときは、下の metrics の並び順にする。
 */
export const buildMemberReviews = (
  rows: SeasonRows,
  awards: Award[],
): MemberReview[] => {
  const { batting, pitching, contribution, eventCount } = rows;

  const metric = <T extends Member>(
    source: T[],
    getValue: (row: T) => number,
    format: (value: number) => string,
  ) =>
    new Map(
      rankMemberStats(
        source.filter((r) => getValue(r) > 0),
        getValue,
      ).map((r) => [r.memberId, { rank: r.rank, text: format(r.value) }]),
    );

  const metrics = [
    metric(
      pitching,
      (r) => r.wins,
      (v) => `${v} 勝`,
    ),
    metric(
      batting,
      (r) => r.homeRuns,
      (v) => `本塁打 ${v} 本`,
    ),
    metric(
      batting,
      (r) => r.hits,
      (v) => `安打 ${v} 本`,
    ),
    metric(
      batting,
      (r) => r.rbi,
      (v) => `打点 ${v}`,
    ),
    metric(
      batting,
      (r) => r.stolenBases,
      (v) => `盗塁 ${v}`,
    ),
    metric(
      pitching,
      (r) => r.strikeouts,
      (v) => `奪三振 ${v}`,
    ),
    metric(
      contribution,
      (r) => r.mvpCount,
      (v) => `MVP ${v} 回`,
    ),
    metric(
      batting,
      (r) => r.walks,
      (v) => `四死球で ${v} 回出塁`,
    ),
    metric(
      contribution,
      (r) => r.attendedCount,
      (v) => `${v} 回参加`,
    ),
  ];

  const members = contribution.filter(
    (r) =>
      (calculateAttendanceRate(r.attendedCount, eventCount) ?? 0) >=
      MIN_ATTENDANCE_RATE,
  );
  const battingById = new Map(batting.map((r) => [r.memberId, r]));
  const pitchingById = new Map(pitching.map((r) => [r.memberId, r]));

  const reviews = members.map((member) => {
    const b = battingById.get(member.memberId);
    const p = pitchingById.get(member.memberId);

    const highlights = metrics
      .flatMap((values) => values.get(member.memberId) ?? [])
      .map(({ text, rank }) => ({
        text,
        rank: rank <= SHOWN_RANK ? rank : null,
      }))
      // sort は安定なので、上位でない記録どうしは metrics の並び順のまま残る
      .sort((a, b) => (a.rank ?? 99) - (b.rank ?? 99))
      .slice(0, HIGHLIGHT_COUNT);

    return {
      memberId: member.memberId,
      name: member.name,
      uniformNumber: member.uniformNumber,
      batting: b
        ? [
            { label: "打率", value: formatRate(b.average) },
            { label: "安打", value: String(b.hits) },
            { label: "本塁打", value: String(b.homeRuns) },
            { label: "打点", value: String(b.rbi) },
            { label: "盗塁", value: String(b.stolenBases) },
          ]
        : null,
      pitching: p
        ? [
            { label: "防御率", value: p.era?.toFixed(2) ?? "-" },
            { label: "勝", value: String(p.wins) },
            { label: "敗", value: String(p.losses) },
            { label: "投球回", value: formatInnings(p.outs) },
            { label: "奪三振", value: String(p.strikeouts) },
          ]
        : null,
      awards: awards
        .filter((a) => a.winners.some((w) => w.memberId === member.memberId))
        .map((a) => a.title),
      highlights,
    };
  });

  return reviews.sort((a, b) =>
    (a.uniformNumber ?? "").localeCompare(b.uniformNumber ?? "", "ja", {
      numeric: true,
    }),
  );
};
