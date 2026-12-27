import { getMember } from "@/app/_features/members/api/get-members";
import Page, { generateMetadata } from "@/app/(public)/members/[id]/page";

vi.mock("@/app/_features/members/api/get-members", () => ({
  getMember: vi.fn(),
}));
vi.mock("@/app/(public)/members/[id]/_components/root", () => ({
  Root: () => null,
}));

describe("選手ページ", () => {
  it.each(["abc", "99999999999"])(
    "不正な ID（%s）は、DB に渡さず Not Found にする",
    async (id) => {
      const props = { params: Promise.resolve({ id }) };

      await expect(generateMetadata(props)).rejects.toThrow("404");
      await expect(Page(props)).rejects.toThrow("404");
      expect(getMember).not.toHaveBeenCalled();
    },
  );
});
