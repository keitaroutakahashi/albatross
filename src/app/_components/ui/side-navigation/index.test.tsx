import { fireEvent, render, screen, within } from "@testing-library/react";
import { SideNavigation } from "@/app/_components/ui/side-navigation";

vi.mock("next/navigation", () => ({ usePathname: () => "/records" }));

describe("SideNavigation", () => {
  it("成績の最後に、記録ページへのリンクを出す", async () => {
    render(
      <SideNavigation>
        <button type="button">メニュー</button>
      </SideNavigation>,
    );
    fireEvent.click(screen.getByRole("button", { name: "メニュー" }));

    const group = (await screen.findByText("成績")).parentElement;
    const links = within(group as HTMLElement).getAllByRole("link");

    expect(links.at(-1)).toHaveTextContent("記録");
    expect(links.at(-1)).toHaveAttribute("href", "/records");
  });
});
