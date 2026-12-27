import { getEventType } from "@/app/_features/events/api/get-events";
import Image from "@/app/(public)/events/[id]/opengraph-image";
import Page, { generateMetadata } from "@/app/(public)/events/[id]/page";

vi.mock("@/app/_features/events/api/get-events", () => ({
  getEventType: vi.fn(),
  getPractice: vi.fn(),
}));
vi.mock("@/app/_features/games/api/get-games", () => ({ getGame: vi.fn() }));
vi.mock("@/app/_features/share/image/common-image", () => ({
  renderCommonImage: vi.fn(),
}));
vi.mock("@/app/_features/share/image/game-image", () => ({
  renderGameImage: vi.fn(),
}));
vi.mock("@/app/(public)/events/[id]/_components/game/root", () => ({
  Root: () => null,
}));
vi.mock("@/app/(public)/events/[id]/_components/practice/root", () => ({
  Root: () => null,
}));

describe("イベントページ", () => {
  it.each(["abc", "1abc", "99999999999"])(
    "不正な ID（%s）は、DB に渡さず Not Found にする（共有画像も同じ）",
    async (id) => {
      const props = { params: Promise.resolve({ id }) };

      await expect(generateMetadata(props)).rejects.toThrow("404");
      await expect(Page(props)).rejects.toThrow("404");
      await expect(Image(props)).rejects.toThrow("404");
      expect(getEventType).not.toHaveBeenCalled();
    },
  );
});
