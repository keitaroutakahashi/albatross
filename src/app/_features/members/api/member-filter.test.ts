import { getBattingLeaders } from "@/app/_features/members/api/get-batting-leaders";
import { getBattingStats } from "@/app/_features/members/api/get-batting-stats";
import { getContributionStats } from "@/app/_features/members/api/get-contribution-stats";
import { getPitchingLeaders } from "@/app/_features/members/api/get-pitching-leaders";
import { getPitchingStats } from "@/app/_features/members/api/get-pitching-stats";
import prisma from "@/lib/prisma";

vi.mock("@/lib/prisma", () => ({
  default: {
    game: { count: vi.fn() },
    gameMember: { findMany: vi.fn() },
    pitchingResult: { findMany: vi.fn() },
    event: { findMany: vi.fn() },
    member: { findMany: vi.fn() },
  },
}));

beforeEach(() => {
  vi.mocked(prisma.game.count).mockResolvedValue(0);
  vi.mocked(prisma.gameMember.findMany).mockResolvedValue([]);
  vi.mocked(prisma.pitchingResult.findMany).mockResolvedValue([]);
  vi.mocked(prisma.event.findMany).mockResolvedValue([]);
  vi.mocked(prisma.member.findMany).mockResolvedValue([]);
});

const battingMember = () =>
  vi.mocked(prisma.gameMember.findMany).mock.calls[0]?.[0]?.where?.member;

const pitchingMember = () => {
  const where = vi.mocked(prisma.pitchingResult.findMany).mock.calls[0]?.[0]
    ?.where?.gameMember;
  return (where as { member?: unknown } | undefined)?.member;
};

const contributionMember = () =>
  vi.mocked(prisma.member.findMany).mock.calls[0]?.[0]?.where;

// 過去の記録を残すため、後で退団した選手も集計から消さない
describe.each([
  { name: "打撃成績", fetch: getBattingStats, memberWhere: battingMember },
  { name: "打撃の上位", fetch: getBattingLeaders, memberWhere: battingMember },
  { name: "投手成績", fetch: getPitchingStats, memberWhere: pitchingMember },
  {
    name: "投手の上位",
    fetch: getPitchingLeaders,
    memberWhere: pitchingMember,
  },
  {
    name: "貢献度",
    fetch: getContributionStats,
    memberWhere: contributionMember,
  },
])("$name の集計対象", ({ fetch, memberWhere }) => {
  it("退団者を含み、助っ人は含まない", async () => {
    await fetch(2026);

    expect(memberWhere()).toEqual({ category: "regular" });
  });
});
