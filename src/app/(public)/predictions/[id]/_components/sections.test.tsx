import { render, screen, within } from "@testing-library/react";
import type { TeamBasis } from "@/app/_features/predictions/schemas/prediction";
import { GameFlow } from "@/app/(public)/predictions/[id]/_components/game-flow";
import { HeadToHead } from "@/app/(public)/predictions/[id]/_components/head-to-head";
import { OpponentRecentGames } from "@/app/(public)/predictions/[id]/_components/opponent-recent-games";
import { PredictedLineup } from "@/app/(public)/predictions/[id]/_components/predicted-lineup";
import { TeamComparison } from "@/app/(public)/predictions/[id]/_components/team-comparison";

const team: TeamBasis = {
  games: 10,
  wins: 4,
  losses: 5,
  draws: 1,
  runsForAverage: 5.3,
  runsAgainstAverage: 5.6,
  battingAverage: 0.26,
  walkRate: 0.149,
  walksAllowedRate: 0.275,
  stolenBasesPerGame: null,
};
const opponent: TeamBasis = {
  ...team,
  runsForAverage: 5.6,
  runsAgainstAverage: 7.6,
};

describe("チーム比較", () => {
  const renderRow = (label: string) => {
    render(
      <TeamComparison
        opponentName="相手"
        basis={{
          asOf: "2026-12-27",
          season: 2026,
          team,
          opponent,
          opponentRecentGames: [],
        }}
      />,
    );
    const row = screen.getByRole("row", { name: new RegExp(label) });
    return within(row).getAllByRole("cell");
  };

  it("得点は多い方、失点は少ない方を良いとする", () => {
    const [teamRuns, opponentRuns] = renderRow("平均得点");
    expect(teamRuns).not.toHaveClass("font-bold");
    expect(opponentRuns).toHaveClass("font-bold");
  });

  it("失点は少ない方を良いとする", () => {
    const [teamRuns, opponentRuns] = renderRow("平均失点");
    expect(teamRuns).toHaveClass("font-bold");
    expect(opponentRuns).not.toHaveClass("font-bold");
  });

  it("記録がない項目は - を表示し、良し悪しを付けない", () => {
    for (const cell of renderRow("盗塁（1 試合）")) {
      expect(cell).toHaveTextContent("-");
      expect(cell).not.toHaveClass("font-bold");
    }
  });
});

describe("相手の直近の試合", () => {
  it("相手から見た勝敗とスコアを表示する", () => {
    render(
      <OpponentRecentGames
        games={[
          { date: "2026-11-21", opponent: "A", runsFor: 1, runsAgainst: 2 },
        ]}
      />,
    );
    const item = screen.getByRole("listitem");
    expect(within(item).getByRole("img", { name: "負け" })).toBeInTheDocument();
    expect(item).toHaveTextContent("2026/11/21");
    expect(item).toHaveTextContent("1-2");
  });
});

describe("予想展開", () => {
  it("イニングごとの得点の合計を出す", () => {
    render(
      <GameFlow
        opponentName="相手"
        innings={[
          { team: 1, opponent: 2 },
          { team: 3, opponent: 0 },
        ]}
        scenario="展開"
      />,
    );
    const cells = within(
      screen.getByRole("row", { name: /Albatross/ }),
    ).getAllByRole("cell");
    expect(cells.map((c) => c.textContent)).toEqual(["1", "3", "4"]);
  });
});

describe("直接対決", () => {
  it("献上点を含めたスコアを出し、得点が未入力の試合は出さない", () => {
    const game = (id: number, teamScore: number | null) => ({
      id,
      eventId: id,
      result: "win",
      teamScore,
      opponentScore: 3,
      teamForfeitedRuns: 2,
      opponentForfeitedRuns: 0,
      event: { date: new Date("2026-10-17T13:00:00+09:00") },
    });
    render(
      <HeadToHead
        games={
          [game(1, 4), game(2, null)] as unknown as Parameters<
            typeof HeadToHead
          >[0]["games"]
        }
      />,
    );
    expect(screen.getAllByRole("listitem")).toHaveLength(1);
    expect(screen.getByRole("listitem")).toHaveTextContent("6-3");
  });
});

describe("予想に使ったオーダー", () => {
  it("助っ人には選手ページへのリンクを付けない", () => {
    const entry = { uniformNumber: null, position: null };
    render(
      <PredictedLineup
        isScheduled
        lineup={[
          { ...entry, order: 1, memberId: 1, name: "選手", isGuest: false },
          { ...entry, order: 2, memberId: 2, name: "助っ人", isGuest: true },
        ]}
      />,
    );
    expect(screen.getByRole("link", { name: "選手" })).toHaveAttribute(
      "href",
      "/members/1",
    );
    expect(screen.queryByRole("link", { name: "助っ人" })).toBeNull();
  });
});
