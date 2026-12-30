import { render, screen } from "@testing-library/react";
import { Footer } from "@/app/_components/ui/footer";

vi.mock("next/image", () => ({ default: () => null }));

describe("Footer", () => {
  it("プライバシーポリシーへのリンクを出す", () => {
    render(<Footer />);

    expect(
      screen.getByRole("link", { name: "プライバシーポリシー" }),
    ).toHaveAttribute("href", "/privacy");
  });
});
