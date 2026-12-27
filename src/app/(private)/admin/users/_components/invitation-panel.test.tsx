import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { InvitationPanel } from "@/app/(private)/admin/users/_components/invitation-panel";

const issue = vi.fn();

beforeEach(() => {
  issue.mockResolvedValue({
    ok: true,
    url: "https://example.com/invite/token",
    expiresAt: "2026-12-30T00:00:00.000Z",
  });
});

const clickReissue = () =>
  fireEvent.click(screen.getByRole("button", { name: "招待リンクを再発行" }));

describe("InvitationPanel", () => {
  it("再発行の前に、パスキーも消えることを確認する。やめたら発行しない", () => {
    const confirm = vi.spyOn(window, "confirm").mockReturnValue(false);
    render(<InvitationPanel canSignIn passkeyCount={2} issue={issue} />);

    clickReissue();

    expect(confirm).toHaveBeenCalledExactlyOnceWith(
      expect.stringContaining("登録済みのパスキー"),
    );
    expect(issue).not.toHaveBeenCalled();
    expect(screen.getByText("登録済み（2 件）")).toBeInTheDocument();
  });

  it("再発行したら、リンクを表示して、パスキーを登録待ちにする", async () => {
    vi.spyOn(window, "confirm").mockReturnValue(true);
    render(<InvitationPanel canSignIn passkeyCount={2} issue={issue} />);

    clickReissue();

    expect(await screen.findByLabelText("招待リンク")).toHaveValue(
      "https://example.com/invite/token",
    );
    expect(screen.getByText("登録待ち")).toBeInTheDocument();
  });

  it.each([0, 2])(
    "発行したあとは、本人が登録を済ませているかもしれないため、もう一度押すと確認する（開いたときに %i 件）",
    async (passkeyCount) => {
      const confirm = vi.spyOn(window, "confirm").mockReturnValue(true);
      render(
        <InvitationPanel canSignIn passkeyCount={passkeyCount} issue={issue} />,
      );
      fireEvent.click(screen.getByRole("button", { name: /^招待リンクを/ }));
      await screen.findByLabelText("招待リンク");
      // リンクが出た直後は、ボタンがまだ処理中で押せないことがある
      await waitFor(() =>
        expect(
          screen.getByRole("button", { name: "招待リンクを再発行" }),
        ).toBeEnabled(),
      );
      confirm.mockClear().mockReturnValue(false);

      clickReissue();

      expect(confirm).toHaveBeenCalledOnce();
      expect(issue).toHaveBeenCalledOnce();
    },
  );

  it("発行に失敗したら、パスキーの件数はそのままにする", async () => {
    vi.spyOn(window, "confirm").mockReturnValue(true);
    issue.mockResolvedValue({ ok: false, message: "発行できません" });
    render(<InvitationPanel canSignIn passkeyCount={2} issue={issue} />);

    clickReissue();

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "発行できません",
    );
    expect(screen.getByText("登録済み（2 件）")).toBeInTheDocument();
  });

  it("未登録のユーザーには、確認なしで発行する", async () => {
    const confirm = vi.spyOn(window, "confirm");
    render(<InvitationPanel canSignIn passkeyCount={0} issue={issue} />);

    fireEvent.click(screen.getByRole("button", { name: "招待リンクを発行" }));

    expect(await screen.findByLabelText("招待リンク")).toBeInTheDocument();
    expect(confirm).not.toHaveBeenCalled();
  });

  it("自分のリンクを再発行するときは、締め出されないよう、画面を閉じないことも確認する", () => {
    const confirm = vi.spyOn(window, "confirm").mockReturnValue(false);
    const { rerender } = render(
      <InvitationPanel canSignIn passkeyCount={1} issue={issue} />,
    );
    clickReissue();
    expect(confirm).toHaveBeenLastCalledWith(
      expect.not.stringContaining("この画面を閉じないでください"),
    );

    rerender(
      <InvitationPanel canSignIn isSelf passkeyCount={1} issue={issue} />,
    );
    clickReissue();
    expect(confirm).toHaveBeenLastCalledWith(
      expect.stringMatching(/あなた自身.*この画面を閉じないでください/),
    );
    expect(issue).not.toHaveBeenCalled();
  });

  it("自分のリンクを発行したあとは、ログインが消えていて次は発行できないため、押せなくする", async () => {
    vi.spyOn(window, "confirm").mockReturnValue(true);
    render(<InvitationPanel canSignIn isSelf passkeyCount={1} issue={issue} />);

    clickReissue();
    await screen.findByLabelText("招待リンク");

    const button = screen.getByRole("button", { name: "招待リンクを再発行" });
    // 処理中の無効化と区別するため、処理中の表示が消えるまで待つ
    await waitFor(() =>
      expect(button.querySelector(".lucide-link")).toBeInTheDocument(),
    );
    expect(button).toBeDisabled();
  });
});
