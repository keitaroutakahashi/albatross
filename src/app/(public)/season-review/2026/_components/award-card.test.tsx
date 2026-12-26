import { fireEvent, render, screen } from "@testing-library/react";
import { AwardCard } from "@/app/(public)/season-review/2026/_components/award-card";

const award = {
  title: "首位打者",
  value: ".400",
  winners: [{ memberId: 3, name: "選手A", uniformNumber: "3" }],
};

describe("AwardCard", () => {
  // ハッシュのリンクは Next のルーターが知らない履歴を作り、戻る操作が効かなくなる
  it("名前を押すと、履歴を増やさずにその選手のカードへ移動する", () => {
    const card = document.createElement("div");
    card.id = "member-3";
    card.tabIndex = -1;
    card.scrollIntoView = vi.fn();
    document.body.append(card);
    render(<AwardCard award={award} cardMemberIds={new Set([3])} />);

    expect(screen.queryByRole("link")).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "選手A" }));

    expect(card.scrollIntoView).toHaveBeenCalled();
    expect(card).toHaveFocus();
    expect(window.location.hash).toBe("");
    card.remove();
  });

  it("カードがない選手の名前は押せない", () => {
    render(<AwardCard award={award} cardMemberIds={new Set()} />);

    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.getByText("選手A")).toBeInTheDocument();
  });
});
