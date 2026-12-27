import { fireEvent, render, screen } from "@testing-library/react";
import { ShareButton } from "@/app/_components/ui/line-share-button";

const getSharedUrl = (props: { path: string; text?: string }) => {
  const open = vi.spyOn(window, "open").mockReturnValue(null);
  render(<ShareButton {...props} label="共有" />);
  fireEvent.click(screen.getByRole("button", { name: "共有" }));

  return open.mock.calls[0][0];
};

describe("ShareButton", () => {
  it("文章が無ければ、ページの URL だけを LINE に渡す", () => {
    expect(getSharedUrl({ path: "/season-review/2026#member-1" })).toBe(
      "https://social-plugins.line.me/lineit/share?url=http%3A%2F%2Flocalhost%3A3000%2Fseason-review%2F2026%23member-1",
    );
  });

  it("文章があれば、URL のあとに、改行や記号もエンコードして付ける", () => {
    expect(getSharedUrl({ path: "/records", text: "あ&い=1\n#う" })).toBe(
      "https://social-plugins.line.me/lineit/share?url=http%3A%2F%2Flocalhost%3A3000%2Frecords&text=%E3%81%82%26%E3%81%84%3D1%0A%23%E3%81%86",
    );
  });
});
