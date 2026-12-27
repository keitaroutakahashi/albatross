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

  it("二塁打・勝利・投球回も、それぞれの呼び方と単位で表示する", () => {
    const { container } = render(
      <MemberRecords
        records={{
          ...empty,
          achievement: {
            milestones: [
              { stat: "wins", target: 1 },
              { stat: "outs", target: 30 },
            ],
            eventId: 7,
            date: "2026.07.04",
            opponentName: null,
          },
          upcoming: [
            { stat: "doubles", target: 5, current: 4, remaining: 1 },
            { stat: "outs", target: 60, current: 54, remaining: 6 },
          ],
        }}
      />,
    );

    const link = screen.getByRole("link");
    expect(link).toHaveTextContent("初勝利を達成！");
    expect(link).toHaveTextContent("通算 10 投球回を達成！");

    const items = screen.getAllByRole("listitem").map((li) => li.textContent);
    expect(items).toEqual([
      "通算 5 二塁打まであと 1 本",
      "通算 20 投球回まであと 2 回",
    ]);
    expect(container.querySelectorAll("[style]")[1]).toHaveStyle({
      width: "90%",
    });
  });
});
