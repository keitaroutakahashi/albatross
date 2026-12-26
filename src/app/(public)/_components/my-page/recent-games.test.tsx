import { render, screen } from "@testing-library/react";
import type { RecentGame } from "@/app/_features/members/api/get-my-stats";
import { RecentGames } from "@/app/(public)/_components/my-page/recent-games";

const game = (overrides: Partial<RecentGame> = {}): RecentGame => ({
  eventId: 1,
  date: "2026.07.04",
  opponentName: "相手A",
  result: "win",
  score: { team: 5, opponent: 2 },
  batting: { plateAppearances: 3, atBats: 3, hits: 0, homeRuns: 0, rbi: 0 },
  stolenBases: 0,
  pitching: null,
  ...overrides,
});

describe("RecentGames", () => {
  it("実際の件数を見出しに出し、各試合を試合ページへのリンクにする", () => {
    render(
      <RecentGames
        games={[game({ eventId: 9 }), game({ eventId: 4, result: "lose" })]}
      />,
    );

    expect(
      screen.getByRole("heading", { name: "直近 2 試合" }),
    ).toBeInTheDocument();
    const links = screen.getAllByRole("link");
    expect(links.map((link) => link.getAttribute("href"))).toEqual([
      "/events/9",
      "/events/4",
    ]);
    expect(links[0]).toHaveTextContent("勝2026.07.04 vs 相手A3打数0安打5-2");
    expect(links[1]).toHaveTextContent(/^負/);
  });

  it("本塁打・打点・盗塁は、あった試合だけに出す", () => {
    render(
      <RecentGames
        games={[
          game({
            batting: {
              plateAppearances: 4,
              atBats: 3,
              hits: 2,
              homeRuns: 1,
              rbi: 3,
            },
            stolenBases: 2,
          }),
        ]}
      />,
    );

    expect(
      screen.getByText("3打数2安打 1本塁打 3打点 2盗塁"),
    ).toBeInTheDocument();
  });

  it("打席が無い試合は「打席なし」とし、代走の盗塁は出す", () => {
    const noPlateAppearance = {
      plateAppearances: 0,
      atBats: 0,
      hits: 0,
      homeRuns: 0,
      rbi: 0,
    };
    render(
      <RecentGames
        games={[
          game({ eventId: 1, batting: noPlateAppearance }),
          game({ eventId: 2, batting: noPlateAppearance, stolenBases: 1 }),
        ]}
      />,
    );

    expect(screen.getByText("打席なし")).toBeInTheDocument();
    expect(screen.getByText("打席なし 1盗塁")).toBeInTheDocument();
  });

  it("登板した試合には、投球の結果も出す", () => {
    render(
      <RecentGames
        games={[
          game({
            eventId: 1,
            pitching: {
              inningsPitched: 5,
              partialOuts: null,
              runs: 2,
              strikeouts: 5,
            },
          }),
          game({
            eventId: 2,
            pitching: {
              inningsPitched: 2,
              partialOuts: 1,
              runs: 0,
              strikeouts: 3,
            },
          }),
          game({ eventId: 3 }),
        ]}
      />,
    );

    expect(screen.getAllByText(/^投手/).map((el) => el.textContent)).toEqual([
      "投手 5回 2失点 5奪三振",
      "投手 2 1/3回 0失点 3奪三振",
    ]);
  });

  it("勝敗・相手・得点が未入力でも、行を出す", () => {
    render(
      <RecentGames
        games={[game({ result: null, opponentName: null, score: null })]}
      />,
    );

    expect(screen.getByRole("link")).toHaveTextContent(
      "-2026.07.04 vs 対戦相手未定3打数0安打-",
    );
  });

  it("出場が無ければ、そのことを伝える", () => {
    render(<RecentGames games={[]} />);

    expect(
      screen.getByText("公式戦の出場はまだありません"),
    ).toBeInTheDocument();
    expect(screen.queryByRole("heading")).not.toBeInTheDocument();
  });
});
