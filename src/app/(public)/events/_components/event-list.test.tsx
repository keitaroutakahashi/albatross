import { render } from "@testing-library/react";
import { EventList } from "@/app/(public)/events/_components/event-list";
import prisma from "@/lib/prisma";

vi.mock("@/lib/prisma", () => ({
  default: { event: { findMany: vi.fn() } },
}));

const renderWithSeason = async (season?: string | string[]) => {
  vi.mocked(prisma.event.findMany).mockResolvedValue([]);
  render(await EventList({ season }));

  return vi.mocked(prisma.event.findMany).mock.calls[0]?.[0]?.where?.season;
};

describe("EventList の年度", () => {
  beforeEach(() => {
    vi.useFakeTimers({ now: new Date("2026-12-26T12:00:00+09:00") });
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it("指定された年度のイベントを取得する", async () => {
    expect(await renderWithSeason("2025")).toEqual({ season: 2025 });
  });

  it.each([
    ["未指定", undefined],
    ["数字ではない", "abc"],
    ["空", ""],
    ["DB の整数に収まらない", "99999999999"],
  ])("%sなら、今の年度のイベントを取得する", async (_, season) => {
    expect(await renderWithSeason(season)).toEqual({ season: 2026 });
  });

  it("複数指定されたら、フィルターの表示と同じく最初の年度を使う", async () => {
    expect(await renderWithSeason(["2025", "2026"])).toEqual({ season: 2025 });
  });
});
