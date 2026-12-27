import { sortMembersByUniformNumber } from "@/app/_features/members/utils/member-order";
import { formatAsYYYYMMDDWithDot } from "@/app/_utils/date/date";
import {
  type AchievedMilestone,
  compareByRemaining,
  findNearMilestones,
  findNextMilestones,
  RECORDS_PAGE_RULES,
  TEAM_RULES,
  type TeamMilestoneStat,
  type UpcomingMilestone,
} from "@/app/_utils/stats/milestones";
import { trackRecords } from "@/app/_utils/stats/record-totals";
import type { Member } from "@/generated/prisma/client";
import prisma from "@/lib/prisma";

export type RecordMember = Pick<Member, "id" | "name" | "uniformNumber">;

export type NearMilestone = {
  member: RecordMember;
  milestone: UpcomingMilestone;
};

export type GameAchievement = {
  eventId: number;
  /** 表示用に整形した開催日 */
  date: string;
  opponentName: string | null;
  team: AchievedMilestone<TeamMilestoneStat>[];
  members: { member: RecordMember; milestone: AchievedMilestone }[];
};

export type RecordsResult = {
  /** チームの次の節目。まだ 0 の記録も含めて、すべて返す */
  team: UpcomingMilestone<TeamMilestoneStat>[];
  /** 在籍中の選手の、あと少しで届く節目。残りが少ない順 */
  near: NearMilestone[];
  /** 節目に届いた試合。新しい順 */
  achievements: GameAchievement[];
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

type Game = Awaited<ReturnType<typeof getGames>>[number];
type GameMember = Game["gameMembers"][number]["member"];

const toRecordMember = ({
  id,
  name,
  uniformNumber,
}: GameMember): RecordMember => ({ id, name, uniformNumber });

/**
 * チームと全選手の通算から、次の節目と、これまでに達成した節目を取得する。
 * 集計対象は「終了した公式戦」（チーム成績・個人成績と同一条件）で、年度をまたいで通算する。
 */
export const getRecords = async (): Promise<RecordsResult> => {
  const games = await getGames();
  const records = trackRecords(games);

  const members = sortMembersByUniformNumber([
    ...new Map(
      games.flatMap((game) =>
        game.gameMembers.map(({ member }) => [member.id, member] as const),
      ),
    ).values(),
  ]);

  return {
    team: findNextMilestones(TEAM_RULES, records.team),
    near: members
      .filter((member) => member.isActive)
      .flatMap((member) => {
        const totals = records.members.get(member.id);
        if (!totals) return [];

        return findNearMilestones(RECORDS_PAGE_RULES, totals).map(
          (milestone) => ({ member: toRecordMember(member), milestone }),
        );
      })
      // sort は安定なので、残りも記録も同じなら背番号順のまま残る
      .sort((a, b) => compareByRemaining(a.milestone, b.milestone)),
    achievements: records.games
      .filter((game) => game.team.length > 0 || game.members.size > 0)
      .map(({ game, team, members: milestonesByMember }) => ({
        eventId: game.eventId,
        date: formatAsYYYYMMDDWithDot(game.event.date),
        opponentName: game.opponent?.name ?? null,
        team,
        members: members.flatMap((member) =>
          (milestonesByMember.get(member.id) ?? []).map((milestone) => ({
            member: toRecordMember(member),
            milestone,
          })),
        ),
      }))
      .reverse(),
  };
};
