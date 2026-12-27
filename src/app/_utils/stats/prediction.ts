/**
 * 試合予想の計算式。値の根拠と検証結果は docs/game-prediction.md を参照。
 * 値を変えたら PREDICTION_FORMULA_VERSION も変える（予想と一緒に保存し、どの式で出したかを残す）
 */
export const PREDICTION_FORMULA_VERSION = "2026-12";

/** 今季・前年・2 年前の試合の重み */
const SEASON_WEIGHTS = [1, 0.5, 0.25];

export const PREDICTION_SEASONS = SEASON_WEIGHTS.length;

/** リーグ平均の 1 試合あたりの得点 */
const LEAGUE_AVERAGE_RUNS = 5.1;

/** 試合数の少ないチームを平均に寄せるために足す、リーグ平均の試合数 */
const PRIOR_GAMES = 5;

/** 得点のばらつき（負の二項分布の r）。小さいほど大量得点と無得点が増える */
const RUNS_DISPERSION = 3;

/** 予想得点の下限。0 点の予想は分布を作れない */
const MIN_EXPECTED_RUNS = 0.5;

/** 確率を求める得点の上限。これ以上の得点の確率は無視できるほど小さい */
const MAX_RUNS = 80;

export type SeasonGame = {
  season: number;
  runsFor: number;
  runsAgainst: number;
};

export type RunsPair = { team: number; opponent: number };

type TeamStrength = { runsFor: number; runsAgainst: number };

export type Outcome = {
  win: number;
  draw: number;
  lose: number;
  /** 10 回に 8 回ほどが収まる得点の幅 */
  teamRange: [number, number];
  opponentRange: [number, number];
};

/** 過去の試合から、新しい年ほど重く見た 1 試合あたりの得点・失点を求める */
export const estimateStrength = (
  games: SeasonGame[],
  targetSeason: number,
): TeamStrength => {
  let weight = PRIOR_GAMES;
  let runsFor = PRIOR_GAMES * LEAGUE_AVERAGE_RUNS;
  let runsAgainst = PRIOR_GAMES * LEAGUE_AVERAGE_RUNS;

  for (const game of games) {
    const w = SEASON_WEIGHTS[targetSeason - game.season] ?? 0;
    weight += w;
    runsFor += w * game.runsFor;
    runsAgainst += w * game.runsAgainst;
  }

  return { runsFor: runsFor / weight, runsAgainst: runsAgainst / weight };
};

export const predictRuns = (
  teamGames: SeasonGame[],
  opponentGames: SeasonGame[],
  targetSeason: number,
): RunsPair => {
  const team = estimateStrength(teamGames, targetSeason);
  const opponent = estimateStrength(opponentGames, targetSeason);

  return {
    team: Math.max(
      MIN_EXPECTED_RUNS,
      team.runsFor + opponent.runsAgainst - LEAGUE_AVERAGE_RUNS,
    ),
    opponent: Math.max(
      MIN_EXPECTED_RUNS,
      opponent.runsFor + team.runsAgainst - LEAGUE_AVERAGE_RUNS,
    ),
  };
};

/** 平均が mean になる負の二項分布で、0 点から順の確率を求める */
const runsDistribution = (mean: number): number[] => {
  const q = mean / (mean + RUNS_DISPERSION);
  const probabilities = [(1 - q) ** RUNS_DISPERSION];
  for (let runs = 1; runs <= MAX_RUNS; runs++) {
    const previous = probabilities[runs - 1] ?? 0;
    probabilities.push((previous * q * (runs - 1 + RUNS_DISPERSION)) / runs);
  }
  return probabilities;
};

const quantile = (distribution: number[], p: number): number => {
  let cumulative = 0;
  for (const [runs, probability] of distribution.entries()) {
    cumulative += probability;
    if (cumulative >= p) return runs;
  }
  return MAX_RUNS;
};

/**
 * 予想得点から、勝ち・引き分け・負けの確率と得点の幅を求める。
 * 乱数で模擬戦を繰り返す代わりに全スコアの確率を足し上げるので、同じ入力なら必ず同じ結果になる
 */
export const calculateOutcome = (expected: RunsPair): Outcome => {
  const team = runsDistribution(expected.team);
  const opponent = runsDistribution(expected.opponent);
  let win = 0;
  let draw = 0;
  let lose = 0;

  for (const [t, teamProbability] of team.entries()) {
    for (const [o, opponentProbability] of opponent.entries()) {
      const probability = teamProbability * opponentProbability;
      if (t > o) win += probability;
      else if (t === o) draw += probability;
      else lose += probability;
    }
  }
  const total = win + draw + lose;

  return {
    win: win / total,
    draw: draw / total,
    lose: lose / total,
    teamRange: [quantile(team, 0.1), quantile(team, 0.9)],
    opponentRange: [quantile(opponent, 0.1), quantile(opponent, 0.9)],
  };
};

/** 画面に出す予想スコア */
export const toPredictedScore = (expected: RunsPair): RunsPair => ({
  team: Math.round(expected.team),
  opponent: Math.round(expected.opponent),
});

/** 確率を整数の % にする。別々に丸めると合計が 100 にならないことがあるため、負けは残りから求める */
export const toOutcomePercents = ({
  win,
  draw,
}: Pick<Outcome, "win" | "draw">) => {
  const winPercent = Math.round(win * 100);
  const drawPercent = Math.round(draw * 100);
  return {
    win: winPercent,
    draw: drawPercent,
    lose: 100 - winPercent - drawPercent,
  };
};
