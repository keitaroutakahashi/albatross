import { issueUserInvitation } from "@/app/(private)/admin/_actions/user";
import { getWebAuthnConfig } from "@/lib/auth/config";
import { issueInvitation } from "@/lib/auth/invitation";

vi.mock("@/lib/prisma", () => ({ default: {} }));
vi.mock("@/app/(private)/admin/_utils/auth", () => ({
  requireAccess: vi.fn(),
}));
vi.mock("@/lib/auth/config", () => ({ getWebAuthnConfig: vi.fn() }));
vi.mock("@/lib/auth/invitation", () => ({ issueInvitation: vi.fn() }));

describe("issueUserInvitation", () => {
  it("招待リンクの URL を返す", async () => {
    vi.mocked(getWebAuthnConfig).mockReturnValue({
      origin: "https://example.com",
      rpID: "example.com",
      rpName: "Albatross",
    });
    vi.mocked(issueInvitation).mockResolvedValue({
      token: "token",
      expiresAt: new Date("2026-12-30T00:00:00Z"),
    });

    expect(await issueUserInvitation(5)).toEqual({
      ok: true,
      url: "https://example.com/invite/token",
      expiresAt: "2026-12-30T00:00:00.000Z",
    });
  });

  it("設定の不備でリンクを作れないときは、パスキーが消えないよう、招待を発行しない", async () => {
    vi.mocked(getWebAuthnConfig).mockImplementation(() => {
      throw new Error("設定が必要です");
    });

    await expect(issueUserInvitation(5)).rejects.toThrow("設定が必要です");
    expect(issueInvitation).not.toHaveBeenCalled();
  });
});
