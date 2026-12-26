import { getSelectableMembers } from "@/app/_features/members/api/get-members";
import prisma from "@/lib/prisma";

vi.mock("@/lib/prisma", () => ({
  default: { member: { findMany: vi.fn() } },
}));

describe("getSelectableMembers", () => {
  it("在籍中の正規メンバーだけを取得する", async () => {
    vi.mocked(prisma.member.findMany).mockResolvedValue([]);

    await getSelectableMembers();

    expect(prisma.member.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { category: "regular", isActive: true },
      }),
    );
  });

  it("背番号の小さい順に、画面で使う項目だけを返す", async () => {
    vi.mocked(prisma.member.findMany).mockResolvedValue([
      { id: 1, name: "十番", uniformNumber: "10", isActive: true },
      { id: 2, name: "番号なし", uniformNumber: null, isActive: true },
      { id: 3, name: "二番", uniformNumber: "2", isActive: true },
    ] as never);

    expect(await getSelectableMembers()).toEqual([
      { id: 3, name: "二番", uniformNumber: "2" },
      { id: 1, name: "十番", uniformNumber: "10" },
      { id: 2, name: "番号なし", uniformNumber: null },
    ]);
  });
});
