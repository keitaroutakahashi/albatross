import { render, screen } from "@testing-library/react";
import type { MemberRecordsResult } from "@/app/_features/members/api/get-member-records";
import { MemberRecords } from "@/app/_features/members/components/member-records";

const empty: MemberRecordsResult = {
  achievement: null,
  streaks: [],
  upcoming: [],
};

describe("MemberRecords", () => {
  it("出すものが無ければ、見出しも表示しない", () => {
    const { container } = render(<MemberRecords records={empty} />);

    expect(container).toBeEmptyDOMElement();
  });

  it("達成した節目を、届いた試合へのリンクで表示する", () => {
    render(
      <MemberRecords
        records={{
          ...empty,
          achievement: {
            milestones: [
              { stat: "hits", target: 10 },
              { stat: "homeRuns", target: 1 },
            ],
            eventId: 7,
            date: "2026.07.04",
            opponentName: "相手チーム",
          },
        }}
      />,
    );

    const link = screen.getByRole("link");
    expect(link).toHaveAttribute("href", "/events/7");
    expect(link).toHaveTextContent("通算 10 安打を達成！");
    expect(link).toHaveTextContent("初本塁打を達成！");
    expect(link).toHaveTextContent("2026.07.04 vs 相手チーム");
  });

  it("連続記録と、次の節目までの残りと進み具合を表示する", () => {
    const { container } = render(
      <MemberRecords
        records={{
          ...empty,
          streaks: [
            { type: "hit", games: 2 },
            { type: "onBase", games: 3 },
          ],
          upcoming: [{ stat: "games", target: 20, current: 18, remaining: 2 }],
        }}
      />,
    );

    const items = screen.getAllByRole("listitem").map((li) => li.textContent);
    expect(items).toEqual([
      "2 試合連続安打中",
      "3 試合連続出塁中",
      "通算 20 試合出場まであと 2 試合",
    ]);
    expect(container.querySelector("[style]")).toHaveStyle({ width: "90%" });
  });
});
