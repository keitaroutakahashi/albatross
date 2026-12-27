-- AlterTable
ALTER TABLE "Opponent" ADD COLUMN     "tsLeagueUrl" TEXT;

-- CreateTable
CREATE TABLE "GamePrediction" (
    "id" SERIAL NOT NULL,
    "opponentId" INTEGER NOT NULL,
    "gameId" INTEGER,
    "winProbability" DOUBLE PRECISION NOT NULL,
    "drawProbability" DOUBLE PRECISION NOT NULL,
    "loseProbability" DOUBLE PRECISION NOT NULL,
    "teamRuns" DOUBLE PRECISION NOT NULL,
    "opponentRuns" DOUBLE PRECISION NOT NULL,
    "teamRunsLow" INTEGER NOT NULL,
    "teamRunsHigh" INTEGER NOT NULL,
    "opponentRunsLow" INTEGER NOT NULL,
    "opponentRunsHigh" INTEGER NOT NULL,
    "scenario" TEXT NOT NULL,
    "innings" JSONB NOT NULL,
    "keyPoints" JSONB NOT NULL,
    "keyPlayers" JSONB NOT NULL,
    "lineup" JSONB NOT NULL,
    "basis" JSONB NOT NULL,
    "formulaVersion" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "GamePrediction_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "GamePrediction_gameId_key" ON "GamePrediction"("gameId");

-- CreateIndex
CREATE INDEX "GamePrediction_opponentId_idx" ON "GamePrediction"("opponentId");

-- AddForeignKey
ALTER TABLE "GamePrediction" ADD CONSTRAINT "GamePrediction_opponentId_fkey" FOREIGN KEY ("opponentId") REFERENCES "Opponent"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "GamePrediction" ADD CONSTRAINT "GamePrediction_gameId_fkey" FOREIGN KEY ("gameId") REFERENCES "Game"("id") ON DELETE CASCADE ON UPDATE CASCADE;

