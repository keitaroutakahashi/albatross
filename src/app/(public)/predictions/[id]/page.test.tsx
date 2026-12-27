import { getPrediction } from "@/app/_features/predictions/api/get-predictions";
import Page, { generateMetadata } from "@/app/(public)/predictions/[id]/page";

vi.mock("@/app/_features/predictions/api/get-predictions", () => ({
  getPrediction: vi.fn(),
}));
vi.mock("@/app/(public)/predictions/[id]/_components/root", () => ({
  Root: () => null,
}));

describe("予想ページ", () => {
  it.each(["abc", "99999999999"])(
    "不正な ID（%s）は、DB に渡さず Not Found にする",
    async (id) => {
      const props = { params: Promise.resolve({ id }) };

      await expect(generateMetadata(props)).rejects.toThrow("404");
      await expect(Page(props)).rejects.toThrow("404");
      expect(getPrediction).not.toHaveBeenCalled();
    },
  );

  it("無い予想は Not Found にする", async () => {
    vi.mocked(getPrediction).mockResolvedValue(null);
    const props = { params: Promise.resolve({ id: "1" }) };

    await expect(Page(props)).rejects.toThrow("404");
  });
});
