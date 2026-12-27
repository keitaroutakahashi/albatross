/**
 * 試合予想の計算式を、過去の試合で検証する。シーズン終了後に、式の重みなどを見直すときに使う。
 * 各試合を「その試合より前の結果だけ」で予想し直し、「毎回、勝率 50%」と比べる。
 *
 *   pnpm prediction:backtest <htmlDir>
 *
 * htmlDir は prediction:data が残したページ（<チーム>-<年>-games.html）の置き場所。
 * 直近の年だけだと重みの良し悪しが分からないため、複数の相手・年を集めてから使う
 */
import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { calculateOutcome, predictRuns } from "@/app/_utils/stats/prediction";
import { parseTeamGames, type TeamGame } from "./ts-league/parse-team";

const [htmlDir] = process.argv.slice(2);
if (!htmlDir) {
  console.error("使い方: pnpm prediction:backtest <htmlDir>");
  process.exit(1);
}

const gamesByTeam = new Map<string, TeamGame[]>();
for (const file of readdirSync(htmlDir)) {
  const m = file.match(/^(.+)-(\d{4})-games\.html$/);
  if (!m?.[1]) continue;
  const slug = m[1];
  const html = readFileSync(path.join(htmlDir, file), "utf-8");
  const games = parseTeamGames(html, { slug, season: Number(m[2]) });
  gamesByTeam.set(slug, [...(gamesByTeam.get(slug) ?? []), ...games]);
}

const firstSeason = Math.min(
  ...[...gamesByTeam.values()].flat().map((g) => g.season),
);
const mean = (values: number[]) =>
  values.reduce((total, v) => total + v, 0) / values.length;

// 両チームのページがある試合は 2 回出てくるので、1 回だけ数える
const seen = new Set<string>();
const results = [...gamesByTeam].flatMap(([slug, games]) =>
  games.flatMap((game) => {
    // 最初の年は、予想の材料になる前年の試合が無い
    if (game.season === firstSeason) return [];
    const key = [
      game.date,
      ...[slug, game.opponentSlug ?? game.opponent].sort(),
      ...[game.runsFor, game.runsAgainst].sort((a, b) => a - b),
    ].join("|");
    if (seen.has(key)) return [];
    seen.add(key);

    const before = (team: string | null) =>
      (gamesByTeam.get(team ?? "") ?? []).filter((g) => g.date < game.date);
    const runs = predictRuns(
      before(slug),
      before(game.opponentSlug),
      game.season,
    );
    const { win, draw } = calculateOutcome(runs);
    const expected = win + draw / 2;
    const margin = game.runsFor - game.runsAgainst;
    const actual = margin > 0 ? 1 : margin < 0 ? 0 : 0.5;
    return [
      {
        season: game.season,
        expected,
        actual,
        margin,
        marginError: Math.abs(runs.team - runs.opponent - margin),
      },
    ];
  }),
);

const report = (label: string, rows: typeof results) => {
  if (rows.length === 0) return;
  const decided = rows.filter((r) => r.margin !== 0);
  const hits = decided.filter((r) => r.expected > 0.5 === r.margin > 0).length;
  const brier = (predict: (r: (typeof rows)[number]) => number) =>
    mean(rows.map((r) => (predict(r) - r.actual) ** 2)).toFixed(4);
  console.log(
    `${label}: ${rows.length} 試合 / 勝敗の的中 ${hits}/${decided.length}（${Math.round((hits / decided.length) * 100)}%） / Brier ${brier((r) => r.expected)}（毎回 50% なら ${brier(() => 0.5)}） / 得点差の誤差 ${mean(rows.map((r) => r.marginError)).toFixed(2)}`,
  );
};

report("全体", results);
for (const season of [...new Set(results.map((r) => r.season))].sort()) {
  report(
    `${season} 年`,
    results.filter((r) => r.season === season),
  );
}
console.log("予想した勝率ごとの、実際の勝率");
for (const [low, high] of [
  [0, 0.4],
  [0.4, 0.5],
  [0.5, 0.6],
  [0.6, 1.01],
] as const) {
  const rows = results.filter((r) => r.expected >= low && r.expected < high);
  if (rows.length === 0) continue;
  console.log(
    `  ${low * 100}〜${Math.min(high, 1) * 100}%: ${rows.length} 試合 / 予想 ${mean(rows.map((r) => r.expected)).toFixed(2)} / 実際 ${mean(rows.map((r) => r.actual)).toFixed(2)}`,
  );
}
