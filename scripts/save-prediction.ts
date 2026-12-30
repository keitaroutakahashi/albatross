/**
 * 試合予想を保存する。--apply を付けるまでは内容の確認だけ行う。
 * 予定の試合の予想は、試合が始まるまで上書きできる。始まった後は変更できない。
 * 予定のない相手との予想は、相手ごとに 1 件だけ持ち、作り直すと上書きする。
 *
 *   pnpm prediction:save (--event <イベント ID> | --opponent <名前>) <data.json> <text.json> [--apply]
 *
 * data.json は prediction:data の出力、text.json は AI が書いた文章（形は predictionTextSchema）
 */
import { readFileSync } from "node:fs";
import { config } from "dotenv";
import { z } from "zod";
import { predictionTextSchema } from "@/app/_features/predictions/schemas/prediction";
import {
  calculateOutcome,
  PREDICTION_FORMULA_VERSION,
  toOutcomePercents,
  toPredictedScore,
} from "@/app/_utils/stats/prediction";
import { predictionDataSchema } from "./prediction/data";
import { loadTarget, parseTargetArgs, toLineup } from "./prediction/target";
import { reflectToSite } from "./site/revalidate";

// lib/prisma.ts は読み込み時に DATABASE_URL を参照するため、先に環境変数を読み込む
config({ path: ".env.local", quiet: true });

const USAGE =
  "使い方: pnpm prediction:save (--event <イベント ID> | --opponent <名前>) <data.json> <text.json> [--apply]";

const { default: prisma } = await import("@/lib/prisma");

const readJson = <T extends z.ZodType>(schema: T, file: string): z.infer<T> => {
  const result = schema.safeParse(JSON.parse(readFileSync(file, "utf-8")));
  if (!result.success) {
    throw new Error(`${file} の形が違います\n${z.prettifyError(result.error)}`);
  }
  return result.data;
};

const main = async () => {
  const args = parseTargetArgs(USAGE);
  const [dataPath, textPath] = args.positionals;
  if (!dataPath || !textPath) throw new Error(USAGE);

  const data = readJson(predictionDataSchema, dataPath);
  const text = readJson(predictionTextSchema, textPath);
  const target = await loadTarget(prisma, args);
  const gameId = target.game?.id ?? null;
  const outcome = calculateOutcome(data.runs);
  const score = toPredictedScore(data.runs);

  const errors: string[] = [];
  if (data.opponentId !== target.opponent.id || data.gameId !== gameId) {
    errors.push("data.json が、指定した試合・対戦相手のものではありません");
  }
  if (data.formulaVersion !== PREDICTION_FORMULA_VERSION) {
    errors.push(
      "計算式が変わっています。prediction:data からやり直してください",
    );
  }
  if (
    JSON.stringify(data.lineup) !== JSON.stringify(toLineup(target.gameMembers))
  ) {
    errors.push(
      "材料を集めた後にオーダーが変わっています。prediction:data からやり直してください",
    );
  }
  for (const side of ["team", "opponent"] as const) {
    const total = text.innings.reduce((sum, inning) => sum + inning[side], 0);
    if (total !== score[side]) {
      errors.push(
        `イニング別の予想の合計（${side}: ${total}）が、予想スコア（${score[side]}）と合いません`,
      );
    }
    for (const { name } of text.keyPlayers[side]) {
      if (!data.playerNames[side].includes(name)) {
        errors.push(`キーマンの「${name}」が材料の選手にいません（${side}）`);
      }
    }
  }

  const existing = await prisma.gamePrediction.findFirst({
    where:
      gameId === null ? { gameId, opponentId: target.opponent.id } : { gameId },
  });

  const percents = toOutcomePercents(outcome);
  console.log(
    "== 保存先 ==",
    `${target.opponent.name} 戦 / ${target.game ? `イベント ${target.game.eventId}` : "予定のない相手"} / ${existing ? `既存の予想 ${existing.id} を上書き` : "新規作成"}`,
  );
  console.log(
    `== 勝率 == 勝ち ${percents.win}% / 引き分け ${percents.draw}% / 負け ${percents.lose}%`,
  );
  console.log(`== 予想スコア == ${score.team}-${score.opponent}`);
  console.log(JSON.stringify(text, null, 2));
  console.log(`\n== エラー (${errors.length}) ==`);
  for (const e of errors) console.log(`- ${e}`);
  if (errors.length > 0) {
    process.exitCode = 1;
    return;
  }
  if (!args.apply) {
    console.log("\n--apply を付けていないため、書き込みは行っていません");
    return;
  }

  const values = {
    winProbability: outcome.win,
    drawProbability: outcome.draw,
    loseProbability: outcome.lose,
    teamRuns: data.runs.team,
    opponentRuns: data.runs.opponent,
    teamRunsLow: outcome.teamRange[0],
    teamRunsHigh: outcome.teamRange[1],
    opponentRunsLow: outcome.opponentRange[0],
    opponentRunsHigh: outcome.opponentRange[1],
    ...text,
    lineup: data.lineup,
    basis: data.basis,
    formulaVersion: data.formulaVersion,
    opponentId: target.opponent.id,
  };
  const saved = await prisma.$transaction(async (tx) => {
    // 次から URL の入力を省けるようにする。登録済みの値は変えない
    if (target.opponent.tsLeagueUrl === null) {
      await tx.opponent.update({
        where: { id: target.opponent.id },
        data: { tsLeagueUrl: data.opponentUrl },
      });
    }
    return existing
      ? tx.gamePrediction.update({ where: { id: existing.id }, data: values })
      : tx.gamePrediction.create({ data: { ...values, gameId } });
  });
  console.log(`\n保存しました: /predictions/${saved.id}`);
  await reflectToSite();
};

try {
  await main();
} catch (error) {
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
} finally {
  await prisma.$disconnect();
}
