import { render } from "@testing-library/react";
import { getLinkableMembers, getUser } from "@/app/(private)/admin/_data/user";
import { InvitationPanel } from "@/app/(private)/admin/users/_components/invitation-panel";
import Page from "@/app/(private)/admin/users/[id]/page";
import { requireUser } from "@/lib/auth/current-user";

vi.mock("@/app/(private)/admin/_actions/user", () => ({
  deleteUser: vi.fn(),
  issueUserInvitation: vi.fn(),
  updateUser: vi.fn(),
}));
vi.mock("@/app/(private)/admin/_data/user", () => ({
  getLinkableMembers: vi.fn(),
  getUser: vi.fn(),
}));
vi.mock("@/app/(private)/admin/users/_components/invitation-panel", () => ({
  InvitationPanel: vi.fn(),
}));
vi.mock("@/app/(private)/admin/users/_components/user-form", () => ({
  UserForm: () => null,
}));
vi.mock("@/lib/auth/current-user", () => ({ requireUser: vi.fn() }));

describe("ユーザーの編集画面", () => {
  it.each([
    { currentUserId: 5, isSelf: true },
    { currentUserId: 1, isSelf: false },
  ])(
    "ログイン中のユーザー（$currentUserId）が、ユーザー 5 本人かどうかを招待パネルに渡す",
    async ({ currentUserId, isSelf }) => {
      vi.mocked(requireUser).mockResolvedValue({ id: currentUserId } as never);
      vi.mocked(getLinkableMembers).mockResolvedValue([]);
      vi.mocked(getUser).mockResolvedValue({
        id: 5,
        email: "a@example.com",
        name: null,
        role: "admin",
        _count: { passkeys: 1 },
      } as never);

      render(await Page({ params: Promise.resolve({ id: "5" }) }));

      expect(vi.mocked(InvitationPanel).mock.calls[0][0]).toMatchObject({
        isSelf,
      });
    },
  );
});
