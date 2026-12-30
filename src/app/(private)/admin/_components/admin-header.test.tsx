import { render, screen } from "@testing-library/react";
import { AdminHeader } from "@/app/(private)/admin/_components/admin-header";

describe("AdminHeader", () => {
  it("公開サイトは別のタブで開く（同じタブだと、戻った管理画面がアクセス解析に入る）", () => {
    render(<AdminHeader />);

    const link = screen.getByRole("link", { name: "公開サイト" });
    expect(link).toHaveAttribute("target", "_blank");
    expect(link).toHaveAttribute("rel", "noopener noreferrer");
  });
});
