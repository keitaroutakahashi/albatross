import { render, screen } from "@testing-library/react";
import ErrorPage from "@/app/(auth)/error";

describe("ログイン・招待のエラー画面", () => {
  it("公開ページへのリンクを出さない（戻ったときに、招待のトークンがアクセス解析に入る）", () => {
    render(<ErrorPage />);

    expect(screen.getByText(/エラーが発生しました/)).toBeInTheDocument();
    expect(screen.queryByRole("link")).not.toBeInTheDocument();
  });
});
