import {
  basisSchema,
  inningsSchema,
  keyPlayersSchema,
  keyPointsSchema,
  lineupSchema,
} from "@/app/_features/predictions/schemas/prediction";
import prisma from "@/lib/prisma";

const predictionInclude = {
  opponent: true,
  game: { include: { event: true, ground: true, league: true } },
} as const;

/**
 * 予想した後に試合の対戦相手が変わると、別の相手との予想になる。
 * 新しい相手で作り直す（上書きする）まで、どのページにも出さない
 */
const isOutdated = (prediction: {
  opponentId: number;
  game: { opponentId: number | null } | null;
}) =>
  prediction.game !== null &&
  prediction.game.opponentId !== prediction.opponentId;

export const getPrediction = async (id: number) => {
  const prediction = await prisma.gamePrediction.findUnique({
    where: { id },
    include: predictionInclude,
  });
  if (!prediction || isOutdated(prediction)) return null;

  return {
    ...prediction,
    innings: inningsSchema.parse(prediction.innings),
    keyPoints: keyPointsSchema.parse(prediction.keyPoints),
    keyPlayers: keyPlayersSchema.parse(prediction.keyPlayers),
    lineup: lineupSchema.parse(prediction.lineup),
    basis: basisSchema.parse(prediction.basis),
  };
};

export type PredictionDetail = NonNullable<
  Awaited<ReturnType<typeof getPrediction>>
>;

export const getPredictions = async () => {
  const predictions = await prisma.gamePrediction.findMany({
    select: {
      id: true,
      opponentId: true,
      winProbability: true,
      drawProbability: true,
      teamRuns: true,
      opponentRuns: true,
      updatedAt: true,
      opponent: { select: { name: true } },
      game: {
        select: {
          opponentId: true,
          event: { select: { date: true, status: true } },
        },
      },
    },
    // 作り直すと上書きになるため、作った日時ではなく更新した日時で並べる
    orderBy: { updatedAt: "desc" },
  });
  return predictions.filter((prediction) => !isOutdated(prediction));
};

export type PredictionListItem = Awaited<
  ReturnType<typeof getPredictions>
>[number];

/** 試合の予想の id。無いときと、予想の後に対戦相手が変わったときは null */
export const getGamePredictionId = async (game: {
  id: number;
  opponentId: number | null;
}): Promise<number | null> => {
  const prediction = await prisma.gamePrediction.findUnique({
    where: { gameId: game.id },
    select: { id: true, opponentId: true },
  });
  return prediction && prediction.opponentId === game.opponentId
    ? prediction.id
    : null;
};

export const getHeadToHead = async (opponentId: number, before: Date | null) =>
  prisma.game.findMany({
    where: {
      opponentId,
      event: {
        status: "completed",
        ...(before ? { date: { lt: before } } : {}),
      },
    },
    include: { event: true },
    orderBy: { event: { date: "desc" } },
  });

export type HeadToHeadGame = Awaited<ReturnType<typeof getHeadToHead>>[number];
