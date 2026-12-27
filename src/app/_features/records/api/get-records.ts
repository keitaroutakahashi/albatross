import { sortMembersByUniformNumber } from "@/app/_features/members/utils/member-order";
import { formatAsYYYYMMDDWithDot } from "@/app/_utils/date/date";
import {
  type GrandChallenge,
  type GrandChallenger,
  groupGrandChallenges,
  groupSoonPlayers,
  type SoonPlayer,
} from "@/app/_utils/stats/milestone-pace";
import {
  type AchievedMilestone,
  findNextMilestones,
  TEAM_RULES,
  type TeamMilestoneStat,
  type UpcomingMilestone,
} from "@/app/_utils/stats/milestones";
import { trackRecords } from "@/app/_utils/stats/record-totals";
import type { Member } from "@/generated/prisma/client";
import prisma from "@/lib/prisma";

export type RecordMember = Pick<Member, "id" | "name" | "uniformNumber">;

export type MilestonePlayer = SoonPlayer<RecordMember>;

export type ReachPlayer = MilestonePlayer & {
  /** 次の公式戦の参加メンバーか */
  playsNextGame: boolean;
};

export type GameInfo = {
  eventId: number;
  /** 表示用に整形した開催日 */
  date: string;
  opponentName: string | null;
};

export type GrandAchievement = GameInfo & {
  member: RecordMember;
  milestone: AchievedMilestone;
};

export type RecordsResult = {
  /** チームの次の節目。まだ 0 の記録も含めて、すべて返す */
  team: UpcomingMilestone<TeamMilestoneStat>[];
  /**
   * リーチがある在籍中の選手と、そのリーチ。次の公式戦に出る選手を先に、それぞれ早く届きそうな順。
   * 大記録の節目は grand.close に入れ、reach と soon には含めない
   */
  reach: ReachPlayer[];
  /** リーチは無いが、もうすぐ届く節目がある在籍中の選手。早く届きそうな順 */
  soon: MilestonePlayer[];
  /** 次の公式戦。参加メンバーにリーチの選手がいなければ null */
  nextGame: GameInfo | null;
  grand: {
    /** これまでの大記録。退団した選手も含め、新しい順 */
    achieved: GrandAchievement[];
    /** もうすぐ大記録に届く在籍中の選手。早く届きそうな順 */
    close: GrandChallenger<RecordMember>[];
    /** 記録ごとに、次の大記録に最も近い在籍中の選手。close の選手は除く。早く届きそうな順 */
    challengers: GrandChallenge<RecordMember>[];
  };
};

const getGames = () =>
  prisma.game.findMany({
    where: { gameType: "official", event: { status: "completed" } },
    select: {
      eventId: true,
      result: true,
      teamScore: true,
      opponentScore: true,
      opponent: { select: { name: true } },
      event: { select: { date: true } },
      gameMembers: {
        select: {
          memberId: true,
          stolenBases: true,
          plateAppearances: {
            select: { result: true, rbi: true, isScoringPosition: true },
          },
          pitchingResult: {
            select: {
              inningsPitched: true,
              partialOuts: true,
              strikeouts: true,
              isResponsible: true,
            },
          },
          member: {
            select: {
              id: true,
              name: true,
              uniformNumber: true,
              category: true,
              isActive: true,
            },
          },
        },
      },
    },
    orderBy: [{ event: { date: "asc" } }, { gameNumber: "asc" }],
  });

/** 通算に入るのは公式戦だけなので、練習試合と種別が未定の試合は飛ばす */
const getNextOfficialGame = () =>
  prisma.game.findFirst({
    where: {
      gameType: "official",
      event: { status: "scheduled", date: { gte: new Date() } },
    },
    select: {
      eventId: true,
      opponent: { select: { name: true } },
      event: { select: { date: true } },
      participants: { select: { memberId: true } },
    },
    orderBy: [{ event: { date: "asc" } }, { gameNumber: "asc" }],
  });

type Game = Awaited<ReturnType<typeof getGames>>[number];
type GameMember = Game["gameMembers"][number]["member"];

const toRecordMember = ({
  id,
  name,
  uniformNumber,
}: GameMember): RecordMember => ({ id, name, uniformNumber });

const toGameInfo = ({
  eventId,
  event,
  opponent,
}: Pick<Game, "eventId" | "event" | "opponent">): GameInfo => ({
  eventId,
  date: formatAsYYYYMMDDWithDot(event.date),
  opponentName: opponent?.name ?? null,
});

const applyNextGame = (
  players: MilestonePlayer[],
  game: Awaited<ReturnType<typeof getNextOfficialGame>>,
): Pick<RecordsResult, "reach" | "nextGame"> => {
  const participantIds = new Set(game?.participants.map((p) => p.memberId));
  const reach = players
    .map((player) => ({
      ...player,
      playsNextGame: participantIds.has(player.member.id),
    }))
    .sort((a, b) => Number(b.playsNextGame) - Number(a.playsNextGame));

  return {
    reach,
    nextGame:
      game && reach.some((p) => p.playsNextGame) ? toGameInfo(game) : null,
  };
};

/**
 * チームと全選手の通算から、次の節目と、これまでに達成した大記録を取得する。
 * 集計対象は「終了した公式戦」（チーム成績・個人成績と同一条件）で、年度をまたいで通算する。
 */
export const getRecords = async (): Promise<RecordsResult> => {
  const [games, nextOfficialGame] = await Promise.all([
    getGames(),
    getNextOfficialGame(),
  ]);
  const records = trackRecords(games);

  const members = sortMembersByUniformNumber([
    ...new Map(
      games.flatMap((game) =>
        game.gameMembers.map(({ member }) => [member.id, member] as const),
      ),
    ).values(),
  ]);

  const players = members.flatMap((member) => {
    const totals = records.members.get(member.id);

    return totals ? [{ member, totals }] : [];
  });
  const activePlayers = players
    .filter(({ member }) => member.isActive)
    .map(({ member, totals }) => ({ member: toRecordMember(member), totals }));
  const { reach, soon } = groupSoonPlayers(activePlayers);

  return {
    team: findNextMilestones(TEAM_RULES, records.team),
    ...applyNextGame(reach, nextOfficialGame),
    soon,
    grand: {
      achieved: records.games.toReversed().flatMap(({ game, grand }) =>
        players.flatMap(({ member }) =>
          (grand.get(member.id) ?? []).map((milestone) => ({
            ...toGameInfo(game),
            member: toRecordMember(member),
            milestone,
          })),
        ),
      ),
      ...groupGrandChallenges(activePlayers),
    },
  };
};
