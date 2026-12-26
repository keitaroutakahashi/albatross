import { fireEvent, render, screen, within } from "@testing-library/react";
import { fetchMemberStats } from "@/app/_actions/fetch-member-stats";
import { ALL_SEASONS } from "@/app/_constants/stats";
import type { MemberStatsResult } from "@/app/_features/members/api/get-member-stats";
import { summarizeBatting } from "@/app/_utils/stats/batting-summary";
import { Stats } from "@/app/(public)/members/[id]/_components/stats";
import type { SeasonModel } from "@/generated/prisma/models/Season";

vi.mock("@/app/_actions/fetch-member-stats", () => ({
  fetchMemberStats: vi.fn(),
}));

// jsdom に無く、Radix の Select が開くときに呼ぶ
Element.prototype.scrollIntoView = () => {};

const statsWithRbi = (season: string, rbi: number): MemberStatsResult => ({
  season,
  games: 1,
  stolenBases: 0,
  batting: { ...summarizeBatting([]), plateAppearances: 1, rbi },
  hitDirections: [],
  groundBatting: [],
  monthlyBatting: [],
  orderBatting: [],
  positionBatting: [],
  atBatNumberBatting: [],
  pitching: null,
  rolePitching: [],
  groundPitching: [],
  monthlyPitching: [],
  positionGames: [],
  mvpGames: [],
});

const seasons = [
  { id: 1, season: 2026 },
  { id: 2, season: 2025 },
] as SeasonModel[];

const battingCard = () => within(screen.getByRole("region", { name: "打撃" }));

describe("Stats", () => {
  it("主な指標を、MVP の一覧より先に出す", () => {
    render(
      <Stats
        memberId={7}
        seasons={seasons}
        initialStats={{
          ...statsWithRbi(ALL_SEASONS, 21),
          mvpGames: [
            {
              eventId: 12,
              date: "2026.07.04",
              opponentName: "相手チーム",
              comment: null,
            },
          ],
        }}
      />,
    );

    const keyStats = screen.getByRole("region", { name: "打撃" });
    expect(keyStats.compareDocumentPosition(screen.getByText("MVP"))).toBe(
      Node.DOCUMENT_POSITION_FOLLOWING,
    );
  });

  it("年度を切り替えると、先頭の指標もその年度の値になる", async () => {
    vi.mocked(fetchMemberStats).mockImplementation(async (_, season) =>
      statsWithRbi(season, season === "2025" ? 8 : 0),
    );
    render(
      <Stats
        memberId={7}
        seasons={seasons}
        initialStats={statsWithRbi(ALL_SEASONS, 21)}
      />,
    );
    expect(battingCard().getByText("21")).toBeInTheDocument();

    fireEvent.keyDown(screen.getByRole("combobox"), { key: "ArrowDown" });
    fireEvent.keyDown(
      screen.getByRole("option", { name: "2025年度シーズン" }),
      { key: "Enter" },
    );

    expect(await battingCard().findByText("8")).toBeInTheDocument();
    expect(battingCard().queryByText("21")).not.toBeInTheDocument();
    expect(fetchMemberStats).toHaveBeenCalledExactlyOnceWith(7, "2025");
  });
});
