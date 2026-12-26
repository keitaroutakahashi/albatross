import { fireEvent, render, screen } from "@testing-library/react";
import { MvpGames } from "@/app/(public)/members/[id]/_components/mvp-games";

const rows = [
  {
    eventId: 12,
    date: "2026.07.04",
    opponentName: "相手チーム",
    comment: "サヨナラ打",
  },
  { eventId: 8, date: "2026.05.10", opponentName: null, comment: null },
];

describe("MvpGames", () => {
  it("最初は閉じていて、回数だけが見える", () => {
    render(<MvpGames rows={rows} />);

    expect(screen.getByText("MVP")).toBeVisible();
    expect(screen.getByText("2")).toBeVisible();
    expect(screen.getByText("2026.07.04")).not.toBeVisible();
    expect(screen.getByText("2026.05.10")).not.toBeVisible();
  });

  it("開くと、獲得した試合へのリンクが見える", () => {
    render(<MvpGames rows={rows} />);

    fireEvent.click(screen.getByText("MVP"));

    const [first, second] = screen.getAllByRole("link");
    expect(first).toBeVisible();
    expect(first).toHaveAttribute("href", "/events/12");
    expect(first).toHaveTextContent("2026.07.04相手チームサヨナラ打");
    expect(second).toBeVisible();
    expect(second).toHaveAttribute("href", "/events/8");
    expect(second).toHaveTextContent("2026.05.10対戦相手未定");
  });

  it("獲得していなければ、何も表示しない", () => {
    const { container } = render(<MvpGames rows={[]} />);

    expect(container).toBeEmptyDOMElement();
  });
});
