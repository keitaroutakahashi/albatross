import { render, screen } from "@testing-library/react";
import {
  type GameDetail,
  type GameWithRelations,
  getLatestCompletedGame,
} from "@/app/_features/games/api/get-games";
import { GameCardScoreInfo } from "@/app/_features/games/components/game-card-score-info";
import { getSeasonReview } from "@/app/_features/season-review/api/get-season-review";
import { LatestGame } from "@/app/(public)/_components/latest-game";
import { GameOverview } from "@/app/(public)/events/[id]/_components/game/game-overview";
import prisma from "@/lib/prisma";

vi.mock("next/image", () => ({
  // biome-ignore lint/performance/noImgElement: テスト用の置き換え
  default: ({ alt }: { alt: string }) => <img alt={alt} />,
}));

vi.mock("@/app/_features/games/api/get-games", () => ({
  getLatestCompletedGame: vi.fn(),
}));

vi.mock("@/lib/prisma", () => ({
  default: {
    game: { findMany: vi.fn(), count: vi.fn() },
    gameMember: { findMany: vi.fn() },
    pitchingResult: { findMany: vi.fn() },
    event: { findMany: vi.fn() },
    member: { findMany: vi.fn() },
  },
}));

// 打って 3 点、献上点 4 点、相手が 5 点。献上点を含めると 7-5 の勝ち
const game = {
  eventId: 1,
  isFirstBatting: true,
  result: "win",
  teamScore: 3,
  opponentScore: 5,
  teamForfeitedRuns: 4,
  opponentForfeitedRuns: null,
  groundCourt: null,
  ground: null,
  league: null,
  opponent: { name: "相手" },
  event: {
    id: 1,
    date: new Date("2026-07-30T04:00:00Z"),
    status: "completed",
    cancelReason: null,
  },
};

const text = () => document.body.textContent;

// 献上点は、試合のスコアには含め、チームの得点の集計には含めない
describe("献上点のある試合のスコア", () => {
  it("試合ページ上部は、献上点を含める", () => {
    render(<GameOverview game={game as unknown as GameDetail} />);

    expect(screen.getByText("7")).toBeInTheDocument();
    expect(screen.queryByText("3")).not.toBeInTheDocument();
  });

  it("試合一覧は、献上点を含める", () => {
    render(<GameCardScoreInfo game={game as unknown as GameWithRelations} />);

    expect(screen.getByText("7")).toBeInTheDocument();
    expect(screen.queryByText("3")).not.toBeInTheDocument();
  });

  it("トップの直近の試合は、献上点を含める", async () => {
    vi.mocked(getLatestCompletedGame).mockResolvedValue(
      game as unknown as Awaited<ReturnType<typeof getLatestCompletedGame>>,
    );

    render(await LatestGame());

    expect(text()).toContain("7-5");
  });

  it("シーズンまとめは、試合のスコアには含め、総得点には含めない", async () => {
    vi.mocked(prisma.game.findMany).mockResolvedValue([game] as never);
    vi.mocked(prisma.game.count).mockResolvedValue(1);
    vi.mocked(prisma.gameMember.findMany).mockResolvedValue([]);
    vi.mocked(prisma.pitchingResult.findMany).mockResolvedValue([]);
    vi.mocked(prisma.event.findMany).mockResolvedValue([]);
    vi.mocked(prisma.member.findMany).mockResolvedValue([]);

    const review = await getSeasonReview(2026);

    expect(review.record.runsScored).toBe(3);
    expect(review.record.runsAllowed).toBe(5);
    expect(review.memorableGames).toEqual([
      expect.objectContaining({
        label: "最大点差の勝利",
        score: { team: 7, opponent: 5 },
      }),
    ]);
  });
});
