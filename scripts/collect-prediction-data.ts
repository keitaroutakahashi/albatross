/**
 * 試合予想の材料を集め、勝率と予想得点を計算して JSON に書き出す（DB には書き込まない）。
 * 相手の成績は ts-league のチームページから、自チームの選手の成績は DB から集める。
 * 計算式は src/app/_utils/stats/prediction.ts にあり、ここでは式を持たない。
 *
 *   pnpm prediction:data --event <イベント ID> [--url <相手のチームページ>] <htmlDir> <out.json>
 *   pnpm prediction:data --opponent <対戦相手の名前> [--url <…>] <htmlDir> <out.json>
 *
 * 取得したページは htmlDir に残し、同じ場所を指定すると取得し直さない
 */
import { writeFileSync } from "node:fs";
import { config } from "dotenv";
import { toJstDateTimeLocal } from "@/app/_utils/date/date";
import { getGameTotals } from "@/app/_utils/stats/game-score";
import { summarizeInningScoring } from "@/app/_utils/stats/inning-scoring";
import {
  calculateOutcome,
  PREDICTION_FORMULA_VERSION,
  PREDICTION_SEASONS,
  predictRuns,
  toOutcomePercents,
  toPredictedScore,
} from "@/app/_utils/stats/prediction";
import { pickComparedSeason, toTeamBasis } from "./prediction/basis";
import type { PredictionData } from "./prediction/data";
import { loadTarget, parseTargetArgs, toLineup } from "./prediction/target";
import { loadTeamPlayers } from "./prediction/team-players";
import { TEAM_SLUG } from "./ts-league/own-team";
import type { TeamGame } from "./ts-league/parse-team";
import { createTeamPages } from "./ts-league/team-pages";

// lib/prisma.ts は読み込み時に DATABASE_URL を参照するため、先に環境変数を読み込む
config({ path: ".env.local", quiet: true });

const USAGE =
  "使い方: pnpm prediction:data (--event <イベント ID> | --opponent <名前>) [--url <相手のチームページ>] <htmlDir> <out.json>";

const RECENT_GAMES = 5;
/** これより少ないと、予想がほぼリーグ平均になる */
const MIN_RELIABLE_GAMES = 5;

const { default: prisma } = await import("@/lib/prisma");

const toJstDate = (date: Date) => toJstDateTimeLocal(date).slice(0, 10);

const normalizeTeamName = (name: string) =>
  name.normalize("NFKC").replace(/\s/g, "").toLowerCase();

const findWarnings = (
  opponentName: string,
  pageName: string | null,
  gamesByLabel: Record<string, TeamGame[]>,
) => [
  ...(pageName &&
  normalizeTeamName(pageName) === normalizeTeamName(opponentName)
    ? []
    : [
        `ページのチーム名「${pageName ?? "不明"}」が、対戦相手「${opponentName}」と違います。URL を確認してください`,
      ]),
  ...Object.entries(gamesByLabel)
    .filter(([, games]) => games.length < MIN_RELIABLE_GAMES)
    .map(
      ([label, games]) =>
        `${label}の過去の試合が ${games.length} 試合しかなく、予想はリーグ平均に近くなります`,
    ),
];

const main = async () => {
  const args = parseTargetArgs(USAGE);
  const [htmlDir, outPath] = args.positionals;
  if (!htmlDir || !outPath) throw new Error(USAGE);

  const { opponent, game, gameMembers } = await loadTarget(prisma, args);
  const opponentUrl = args.url ?? opponent.tsLeagueUrl;
  if (!opponentUrl) {
    throw new Error(
      "相手の ts-league のチームページが未登録です。--url で渡してください",
    );
  }
  const slug =
    URL.parse(opponentUrl)?.pathname.match(/^\/team\/([^/]+)\//)?.[1];
  if (!slug || slug === TEAM_SLUG) {
    throw new Error(`相手のチームページの URL ではありません: ${opponentUrl}`);
  }

  const targetDate = toJstDate(game?.date ?? new Date());
  const targetSeason = Number(targetDate.slice(0, 4));
  const seasons = Array.from(
    { length: PREDICTION_SEASONS },
    (_, i) => targetSeason - i,
  );
  const recentSeasons = [targetSeason, targetSeason - 1];

  const pages = createTeamPages(htmlDir, opponentUrl);
  const opponentGames = await pages.readGamesBefore(slug, seasons, targetDate);
  const teamGames = await pages.readGamesBefore(TEAM_SLUG, seasons, targetDate);
  const warnings = findWarnings(
    opponent.name,
    await pages.readTeamName(slug, seasons),
    { 相手: opponentGames, 自チーム: teamGames },
  );

  const runs = predictRuns(teamGames, opponentGames, targetSeason);
  const outcome = calculateOutcome(runs);

  const season = pickComparedSeason(targetSeason, [teamGames, opponentGames]);
  const readBasis = async (teamSlug: string, games: TeamGame[]) =>
    toTeamBasis(
      games.filter((g) => g.season === season),
      await pages.readPlayers(teamSlug, season),
    );
  const basis = {
    asOf: toJstDate(new Date()),
    season,
    team: await readBasis(TEAM_SLUG, teamGames),
    opponent: await readBasis(slug, opponentGames),
    opponentRecentGames: opponentGames.slice(0, RECENT_GAMES).map((g) => ({
      date: g.date,
      opponent: g.opponent,
      runsFor: g.runsFor,
      runsAgainst: g.runsAgainst,
    })),
  };

  const opponentPlayers = [];
  for (const s of recentSeasons) {
    opponentPlayers.push({ season: s, ...(await pages.readPlayers(slug, s)) });
  }

  const pastEvent = {
    status: "completed" as const,
    date: { lt: game?.date ?? new Date() },
  };
  const teamPlayers = await loadTeamPlayers(
    prisma,
    gameMembers,
    recentSeasons,
    pastEvent,
  );
  const pastGames = await prisma.game.findMany({
    where: {
      event: { ...pastEvent, season: { season: { in: recentSeasons } } },
    },
    include: { innings: { orderBy: { inningNumber: "asc" } } },
  });
  const headToHead = await prisma.game.findMany({
    where: { opponentId: opponent.id, event: pastEvent },
    include: { event: true },
    orderBy: { event: { date: "desc" } },
  });

  const data: PredictionData = {
    opponentId: opponent.id,
    gameId: game?.id ?? null,
    opponentUrl: new URL(`/team/${slug}/`, opponentUrl).href,
    formulaVersion: PREDICTION_FORMULA_VERSION,
    runs,
    lineup: toLineup(gameMembers),
    basis,
    playerNames: {
      team: teamPlayers.map((p) => p.name),
      opponent: [
        ...new Set(
          opponentPlayers.flatMap(({ batters, pitchers }) =>
            [...batters, ...pitchers].map((p) => p.name),
          ),
        ),
      ],
    },
  };
  const percents = toOutcomePercents(outcome);
  const score = toPredictedScore(runs);
  const output = {
    ...data,
    warnings,
    opponentName: opponent.name,
    date: game ? toJstDateTimeLocal(game.date) : null,
    // 画面に出る値。イニング別の予想は、合計をこのスコアに合わせる
    display: {
      percents,
      score,
      teamRange: outcome.teamRange,
      opponentRange: outcome.opponentRange,
    },
    opponentPlayers,
    // 相手の先発の予想に使う。登板した投手は、ページに出る順
    opponentPitchersByGame: opponentGames
      .filter((g) => g.season === opponentGames[0]?.season)
      .map((g) => ({ date: g.date, pitchers: g.pitchers })),
    teamPlayers,
    teamInningScoring: summarizeInningScoring(pastGames.map((g) => g.innings)),
    headToHead: headToHead.map((g) => ({
      date: toJstDate(g.event.date),
      totals: getGameTotals(g),
      result: g.result,
      summary: g.summary,
    })),
  };
  writeFileSync(outPath, `${JSON.stringify(output, null, 2)}\n`);

  console.log(
    [
      `${opponent.name} 戦（${output.date ?? "予定なし"}）-> ${outPath}`,
      `ページ: ${pages.getFetchedCount()} 件を取得 / 過去の試合: 自チーム ${teamGames.length}・相手 ${opponentGames.length}`,
      `勝ち ${percents.win}% / 引き分け ${percents.draw}% / 負け ${percents.lose}%、予想スコア ${score.team}-${score.opponent}（${runs.team.toFixed(1)}-${runs.opponent.toFixed(1)}）`,
      `== 警告 (${warnings.length}) ==`,
      ...warnings.map((w) => `- ${w}`),
    ].join("\n"),
  );
};

try {
  await main();
} catch (error) {
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
} finally {
  await prisma.$disconnect();
}
