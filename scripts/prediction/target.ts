import { parseArgs } from "node:util";
import type { Lineup } from "@/app/_features/predictions/schemas/prediction";
import type { Prisma, PrismaClient } from "@/generated/prisma/client";

const gameMembersInclude = {
  include: { member: true },
  orderBy: { battingOrder: "asc" },
} satisfies Prisma.Game$gameMembersArgs;

type GameMembers = Prisma.GameMemberGetPayload<{ include: { member: true } }>[];

export type Target = {
  opponent: { id: number; name: string; tsLeagueUrl: string | null };
  /** 予定のない相手との予想では null */
  game: { id: number; eventId: number; date: Date } | null;
  /** 予想に使うオーダーを組んだ試合の選手（ベンチを含む） */
  gameMembers: GameMembers;
};

export const parseTargetArgs = (usage: string) => {
  const { values, positionals } = parseArgs({
    allowPositionals: true,
    options: {
      event: { type: "string" },
      opponent: { type: "string" },
      url: { type: "string" },
      apply: { type: "boolean", default: false },
    },
  });
  const eventId = values.event === undefined ? null : Number(values.event);
  if (
    (eventId === null) === (values.opponent === undefined) ||
    (eventId !== null && !Number.isInteger(eventId))
  ) {
    throw new Error(usage);
  }
  return { ...values, eventId, opponentName: values.opponent, positionals };
};

const loadScheduledGame = async (
  prisma: PrismaClient,
  eventId: number,
): Promise<Target> => {
  const game = await prisma.game.findUnique({
    where: { eventId },
    include: { event: true, opponent: true, gameMembers: gameMembersInclude },
  });
  if (!game) throw new Error(`イベント ${eventId} の試合が見つかりません`);
  if (!game.opponent) throw new Error("対戦相手が未定の試合は予想できません");
  if (game.event.status !== "scheduled" || game.event.date <= new Date()) {
    throw new Error("始まった試合・終了した試合・中止の試合は予想できません");
  }
  if (toLineup(game.gameMembers).length === 0) {
    throw new Error(
      `オーダーが未登録です。/admin/events/${eventId}/lineup で登録してから、もう一度実行してください`,
    );
  }
  return {
    opponent: game.opponent,
    game: { id: game.id, eventId, date: game.event.date },
    gameMembers: game.gameMembers,
  };
};

const loadOpponent = async (
  prisma: PrismaClient,
  name: string,
): Promise<Target> => {
  const opponent = await prisma.opponent.findUnique({ where: { name } });
  if (!opponent) {
    throw new Error(
      `対戦相手「${name}」が見つかりません。/admin/opponents で登録してください`,
    );
  }
  const latest = await prisma.game.findFirst({
    where: {
      event: { status: "completed" },
      gameMembers: { some: { memberType: "starting" } },
    },
    orderBy: { event: { date: "desc" } },
    include: { gameMembers: gameMembersInclude },
  });
  if (!latest) throw new Error("オーダーのある終了した試合がありません");
  return { opponent, game: null, gameMembers: latest.gameMembers };
};

export const loadTarget = (
  prisma: PrismaClient,
  args: { eventId: number | null; opponentName: string | undefined },
): Promise<Target> =>
  args.eventId === null
    ? loadOpponent(prisma, args.opponentName ?? "")
    : loadScheduledGame(prisma, args.eventId);

export const toLineup = (gameMembers: GameMembers): Lineup =>
  gameMembers.flatMap((gm) =>
    gm.memberType === "starting" && gm.battingOrder !== null
      ? [
          {
            order: gm.battingOrder,
            memberId: gm.memberId,
            name: gm.member.name,
            uniformNumber: gm.member.uniformNumber,
            position: gm.position,
            isGuest: gm.member.category === "guest",
          },
        ]
      : [],
  );
