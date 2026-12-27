import { render, screen, within } from "@testing-library/react";
import {
  getRecords,
  type RecordsResult,
} from "@/app/_features/records/api/get-records";
import { Root } from "@/app/(public)/records/_components/root";

vi.mock("@/app/_features/records/api/get-records", () => ({
  getRecords: vi.fn(),
}));

const empty: RecordsResult = {
  team: [
    { stat: "wins", current: 0, target: 10, remaining: 10 },
    { stat: "hits", current: 0, target: 50, remaining: 50 },
    { stat: "runs", current: 0, target: 50, remaining: 50 },
  ],
  near: [],
  achievements: [],
};

const no1 = { id: 11, name: "選手A", uniformNumber: "1" };
const no2 = { id: 12, name: "選手B", uniformNumber: "2" };

const renderRoot = async (records: Partial<RecordsResult> = {}) => {
  vi.mocked(getRecords).mockResolvedValue({ ...empty, ...records });
  render(await Root());
};

const getSection = (title: string) => {
  const section = screen
    .getByRole("heading", { level: 2, name: title })
    .closest("section");
  if (!section) throw new Error(`${title} のセクションがありません`);

  return within(section);
};

const getItemTexts = (title: string) =>
  getSection(title)
    .getAllByRole("listitem")
    .map((li) => li.textContent);

describe("記録ページ", () => {
  it("集計の対象と、助っ人の扱いを示す", async () => {
    await renderRoot();

    expect(screen.getByText(/公式戦（全年度）の通算/)).toHaveTextContent(
      "チームの記録は助っ人を含み、個人の記録は含みません",
    );
  });

  it("チームの通算と、次の節目までの残りと進み具合を表示する", async () => {
    await renderRoot({
      team: [
        { stat: "wins", current: 48, target: 50, remaining: 2 },
        { stat: "hits", current: 610, target: 650, remaining: 40 },
        { stat: "runs", current: 380, target: 400, remaining: 20 },
      ],
    });

    expect(getItemTexts("チームの記録")).toEqual([
      "勝利48 勝通算 50 勝まであと 2 勝",
      "安打610 本通算 650 安打まであと 40 本",
      "得点380 点通算 400 得点まであと 20 点",
    ]);

    const [wins, , runs] = getSection("チームの記録").getAllByRole("listitem");
    expect(wins.querySelector("[style]")).toHaveStyle({ width: "96%" });
    expect(runs.querySelector("[style]")).toHaveStyle({ width: "95%" });
  });

  it("もうすぐ達成する節目を、選手ページへのリンクで並べる", async () => {
    await renderRoot({
      near: [
        {
          member: no2,
          milestone: { stat: "hits", current: 29, target: 30, remaining: 1 },
        },
        {
          member: no1,
          milestone: { stat: "outs", current: 142, target: 150, remaining: 8 },
        },
        {
          member: no1,
          milestone: { stat: "wins", current: 3, target: 5, remaining: 2 },
        },
      ],
    });

    const links = getSection("もうすぐ達成").getAllByRole("link");
    expect(
      links.map((link) => [link.getAttribute("href"), link.textContent]),
    ).toEqual([
      ["/members/12", "2選手B通算 30 安打あと 1 本"],
      ["/members/11", "1選手A通算 50 投球回あと 2 回 2/3"],
      ["/members/11", "1選手A通算 5 勝あと 2 勝"],
    ]);
  });

  it("達成した記録を試合ごとにまとめ、チームの節目を選手の節目より先に出す", async () => {
    await renderRoot({
      achievements: [
        {
          eventId: 7,
          date: "2026.07.04",
          opponentName: "相手チーム",
          team: [{ stat: "runs", target: 200 }],
          members: [
            { member: no1, milestone: { stat: "hits", target: 10 } },
            { member: no1, milestone: { stat: "outs", target: 150 } },
            { member: no2, milestone: { stat: "wins", target: 5 } },
          ],
        },
        {
          eventId: 3,
          date: "2026.04.02",
          opponentName: null,
          team: [],
          members: [{ member: no2, milestone: { stat: "games", target: 10 } }],
        },
      ],
    });

    const section = getSection("達成した記録");
    const games = section.getAllByRole("heading", { level: 3 });
    expect(games.map((h) => h.textContent)).toEqual([
      "2026.07.04 vs 相手チーム",
      "2026.04.02 vs 対戦相手未定",
    ]);
    expect(
      games.map((h) => within(h).getByRole("link").getAttribute("href")),
    ).toEqual(["/events/7", "/events/3"]);

    const [first, second] = games.map((h) =>
      within(h.parentElement as HTMLElement)
        .getAllByRole("listitem")
        .map((li) => li.textContent),
    );
    expect(first).toEqual([
      "チーム通算 200 得点を達成！",
      "1選手A通算 10 安打",
      "1選手A通算 50 投球回",
      "2選手B通算 5 勝",
    ]);
    expect(second).toEqual(["2選手B通算 10 試合出場"]);
  });

  it("出すものが無い一覧には、その旨を表示する", async () => {
    await renderRoot();

    expect(
      getSection("もうすぐ達成").getByText("もうすぐ届く節目はありません"),
    ).toBeInTheDocument();
    expect(
      getSection("達成した記録").getByText("まだ達成した記録はありません"),
    ).toBeInTheDocument();
    expect(getItemTexts("チームの記録")).toHaveLength(3);
  });
});
