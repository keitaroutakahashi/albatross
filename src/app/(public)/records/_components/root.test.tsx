import { fireEvent, render, screen, within } from "@testing-library/react";
import {
  getRecords,
  type ReachPlayer,
  type RecordMember,
  type RecordsResult,
} from "@/app/_features/records/api/get-records";
import type { UpcomingMilestone } from "@/app/_utils/stats/milestones";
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
  reach: [],
  soon: [],
  nextGame: null,
  grand: { achieved: [], close: [], challengers: [] },
};

const no1 = { id: 11, name: "選手A", uniformNumber: "1" };
const no2 = { id: 12, name: "選手B", uniformNumber: "2" };

const milestone = (
  stat: UpcomingMilestone["stat"],
  current: number,
  target: number,
): UpcomingMilestone => ({
  stat,
  current,
  target,
  remaining: target - current,
});

const reachPlayer = (
  member: RecordMember,
  milestones: UpcomingMilestone[],
  playsNextGame = false,
): ReachPlayer => ({ member, milestones, playsNextGame });

const renderRoot = async (records: Partial<RecordsResult> = {}) => {
  vi.mocked(getRecords).mockResolvedValue({ ...empty, ...records });
  render(await Root());
};

const openTab = (title: string) => {
  fireEvent.mouseDown(screen.getByRole("tab", { name: title }));

  return within(screen.getByRole("tabpanel", { name: title }));
};

const getSection = (name: string) => {
  const section = screen
    .getByRole("heading", { level: 2, name })
    .closest("section");
  if (!section) throw new Error(`${name}のセクションがありません`);

  return section;
};

const getTeamCards = () =>
  within(getSection("チームの記録")).getAllByRole("listitem");

const shareReach = () => {
  const open = vi.spyOn(window, "open").mockReturnValue(null);
  fireEvent.click(
    openTab("もうすぐ達成").getByRole("button", { name: "LINE で共有" }),
  );
  const { searchParams } = new URL(String(open.mock.calls[0][0]));

  return {
    url: new URL(searchParams.get("url") ?? ""),
    text: searchParams.get("text"),
  };
};

const getHeadings = (title: string) =>
  openTab(title)
    .queryAllByRole("heading", { level: 3 })
    .map((h) => h.textContent);

const getLinks = (title: string) =>
  openTab(title)
    .getAllByRole("link")
    .map((link) => [link.getAttribute("href"), link.textContent?.trim()]);

const getItemTexts = (title: string) =>
  openTab(title)
    .getAllByRole("listitem")
    .map((li) => li.textContent);

describe("記録ページ", () => {
  it("集計の対象と、助っ人の扱いを、タブの後ろに示す", async () => {
    await renderRoot();

    const note = screen.getByText(/公式戦（全年度）の通算/);
    expect(note).toHaveTextContent(
      "チームの記録は助っ人を含み、個人の記録は含みません",
    );
    expect(
      screen.getByRole("tabpanel").compareDocumentPosition(note) &
        Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();
  });

  it("チームの通算と、次の節目までの残りと進み具合を表示する", async () => {
    await renderRoot({
      team: [
        { stat: "wins", current: 48, target: 50, remaining: 2 },
        { stat: "hits", current: 610, target: 650, remaining: 40 },
        { stat: "runs", current: 380, target: 400, remaining: 20 },
      ],
    });

    const [wins, hits, runs] = getTeamCards();
    expect([wins, hits, runs].map((li) => li.textContent)).toEqual([
      "勝利48 勝50 勝まであと 2",
      "安打610 本650 安打まであと 40",
      "得点380 点400 得点まであと 20",
    ]);

    expect(wins.querySelector("[style]")).toHaveStyle({ width: "96%" });
    expect(runs.querySelector("[style]")).toHaveStyle({ width: "95%" });
  });

  describe("大記録まであと少し", () => {
    it("選手ページへのリンクで、残りと進み具合を、チームの記録とタブの間に出す", async () => {
      await renderRoot({
        grand: {
          ...empty.grand,
          close: [
            { member: no2, milestone: milestone("outs", 135, 150) },
            { member: no1, milestone: milestone("homeRuns", 9, 10) },
          ],
        },
      });

      const section = getSection("大記録まであと少し");
      const links = within(section).getAllByRole("link");
      expect(
        links.map((link) => [link.getAttribute("href"), link.textContent]),
      ).toEqual([
        ["/members/12", "選手B50 投球回まであと 5 回"],
        ["/members/11", "選手A10 本塁打まであと 1 本"],
      ]);
      expect(links[0].querySelector("[style]")).toHaveStyle({ width: "90%" });
      expect(
        getSection("チームの記録").compareDocumentPosition(section) &
          Node.DOCUMENT_POSITION_FOLLOWING,
      ).toBeTruthy();
      expect(
        section.compareDocumentPosition(screen.getByRole("tablist")) &
          Node.DOCUMENT_POSITION_FOLLOWING,
      ).toBeTruthy();
    });

    it("無ければ、見出しも出さない", async () => {
      await renderRoot();

      expect(
        screen.queryByRole("heading", { name: "大記録まであと少し" }),
      ).not.toBeInTheDocument();
    });
  });

  describe("もうすぐ達成", () => {
    it("リーチの選手を、選手ページへのカードで、残りを付けて並べる", async () => {
      await renderRoot({
        reach: [
          reachPlayer(no2, [
            milestone("rbi", 19, 20),
            milestone("games", 29, 30),
          ]),
          reachPlayer(no1, [milestone("outs", 88, 90)]),
        ],
      });

      expect(getLinks("もうすぐ達成")).toEqual([
        [
          "/members/12",
          "2選手B20 打点まであと 1 打点30 試合出場まであと 1 試合",
        ],
        ["/members/11", "1選手A30 投球回まであと 2/3 回"],
      ]);
      expect(getHeadings("もうすぐ達成")).toEqual(["リーチ"]);
      expect(openTab("もうすぐ達成").getByText("2 人")).toBeInTheDocument();
    });

    it("リーチの選手を、LINE で送る文章にする", async () => {
      await renderRoot({
        reach: [
          reachPlayer(no2, [milestone("rbi", 19, 20)], true),
          reachPlayer(no1, [
            milestone("hits", 29, 30),
            milestone("outs", 88, 90),
          ]),
        ],
      });

      const { url, text } = shareReach();
      expect(url.pathname + url.hash).toBe("/records");
      expect(text).toBe(
        [
          "🏆 リーチの 2 人",
          "選手B 通算 20 打点まであと 1 打点",
          "選手A 通算 30 安打まであと 1 本、通算 30 投球回まであと 2/3 回",
        ].join("\n"),
      );
    });

    it("もうすぐ届く大記録があれば、LINE で送る文章の先頭に入れる", async () => {
      await renderRoot({
        grand: {
          ...empty.grand,
          close: [
            { member: no1, milestone: milestone("outs", 135, 150) },
            { member: no2, milestone: milestone("hits", 98, 100) },
          ],
        },
        reach: [reachPlayer(no2, [milestone("rbi", 19, 20)])],
      });

      expect(shareReach().text).toBe(
        [
          "🏆 大記録まであと少し",
          "選手A 通算 50 投球回まであと 5 回",
          "選手B 通算 100 安打まであと 2 本",
          "",
          "リーチの 1 人",
          "選手B 通算 20 打点まであと 1 打点",
        ].join("\n"),
      );
    });

    it("あと少しの選手を、1 人 1 行で、選手ページへのリンクにして並べる", async () => {
      await renderRoot({
        soon: [
          {
            member: no2,
            milestones: [
              milestone("stolenBases", 8, 10),
              milestone("outs", 82, 90),
            ],
          },
          { member: no1, milestones: [milestone("wins", 3, 5)] },
        ],
      });

      expect(getLinks("もうすぐ達成")).toEqual([
        ["/members/12", "2選手B10 盗塁 あと 2 個 30 投球回 あと 2 回 2/3"],
        ["/members/11", "1選手A5 勝 あと 2 勝"],
      ]);
      expect(getHeadings("もうすぐ達成")).toEqual(["あと少し"]);
      expect(openTab("もうすぐ達成").getByText("2 人")).toBeInTheDocument();
    });

    it.each([
      { opponentName: "相手チーム", text: "次の試合 2026.08.02 vs 相手チーム" },
      { opponentName: null, text: "次の試合 2026.08.02 vs 対戦相手未定" },
    ])(
      "次の試合があれば、試合へのリンク（$text）を最初に出し、出る選手に印を付ける",
      async ({ opponentName, text }) => {
        await renderRoot({
          nextGame: { eventId: 40, date: "2026.08.02", opponentName },
          reach: [
            reachPlayer(no2, [milestone("rbi", 19, 20)], true),
            reachPlayer(no1, [milestone("wins", 4, 5)]),
          ],
        });

        const [game, ...cards] = getLinks("もうすぐ達成");
        expect(game).toEqual(["/events/40", text]);
        expect(cards.map(([href]) => href)).toEqual([
          "/members/12",
          "/members/11",
        ]);
        expect(cards.map(([, card]) => card?.includes("次の試合"))).toEqual([
          true,
          false,
        ]);
      },
    );

    it("次の試合が無ければ、試合の行も印も出さない", async () => {
      await renderRoot({
        reach: [reachPlayer(no1, [milestone("wins", 4, 5)])],
      });

      const section = openTab("もうすぐ達成");
      expect(section.queryByText("次の試合")).not.toBeInTheDocument();
      expect(getLinks("もうすぐ達成").map(([href]) => href)).toEqual([
        "/members/11",
      ]);
    });
  });

  describe("大記録", () => {
    it("届いた大記録を、試合へのリンクで、選手の名前と一緒に表示する", async () => {
      await renderRoot({
        grand: {
          ...empty.grand,
          achieved: [
            {
              eventId: 7,
              date: "2026.07.04",
              opponentName: "相手チーム",
              member: no2,
              milestone: { stat: "hits", target: 50 },
            },
            {
              eventId: 3,
              date: "2026.04.02",
              opponentName: null,
              member: no1,
              milestone: { stat: "outs", target: 150 },
            },
          ],
        },
      });

      expect(getLinks("大記録")).toEqual([
        ["/events/7", "選手B通算 50 安打を達成！2026.07.04 vs 相手チーム"],
        ["/events/3", "選手A通算 50 投球回を達成！2026.04.02 vs 対戦相手未定"],
      ]);
      expect(getHeadings("大記録")).toEqual(["達成した大記録"]);
    });

    it("いちばん近い選手を、達成した大記録より先に出す", async () => {
      await renderRoot({
        grand: {
          ...empty.grand,
          achieved: [
            {
              eventId: 7,
              date: "2026.07.04",
              opponentName: "相手チーム",
              member: no2,
              milestone: { stat: "hits", target: 50 },
            },
          ],
          challengers: [
            {
              stat: "wins",
              players: [{ member: no1, milestone: milestone("wins", 7, 10) }],
            },
          ],
        },
      });

      expect(getHeadings("大記録")).toEqual([
        "いちばん近い選手",
        "達成した大記録",
      ]);
      expect(getLinks("大記録").map(([href]) => href)).toEqual([
        "/members/11",
        "/events/7",
      ]);
    });

    it("記録ごとに、いちばん近い選手へのリンクと、残りと進み具合を並べる", async () => {
      await renderRoot({
        grand: {
          ...empty.grand,
          challengers: [
            {
              stat: "outs",
              players: [
                { member: no2, milestone: milestone("outs", 128, 150) },
              ],
            },
            {
              stat: "hits",
              players: [
                { member: no1, milestone: milestone("hits", 40, 50) },
                { member: no2, milestone: milestone("hits", 40, 50) },
              ],
            },
          ],
        },
      });

      expect(getHeadings("大記録")).toEqual(["いちばん近い選手"]);
      expect(getItemTexts("大記録")).toEqual([
        "50 投球回選手Bあと 7 回 1/3",
        "50 安打選手A選手Bあと 10 本",
      ]);
      expect(getLinks("大記録")).toEqual([
        ["/members/12", "選手B"],
        ["/members/11", "選手A"],
        ["/members/12", "選手B"],
      ]);
      const [, hits] = openTab("大記録").getAllByRole("listitem");
      expect(hits.querySelector("[style]")).toHaveStyle({ width: "80%" });
    });

    it("残りが並んでも目標が違う選手は、それぞれの目標と進み具合を出す", async () => {
      await renderRoot({
        grand: {
          ...empty.grand,
          challengers: [
            {
              stat: "hits",
              players: [
                { member: no2, milestone: milestone("hits", 98, 100) },
                { member: no1, milestone: milestone("hits", 48, 50) },
              ],
            },
          ],
        },
      });

      expect(getItemTexts("大記録")).toEqual([
        "100 安打選手Bあと 2 本50 安打選手Aあと 2 本",
      ]);
      const bars = openTab("大記録")
        .getByRole("listitem")
        .querySelectorAll("[style]");
      expect(bars[0]).toHaveStyle({ width: "98%" });
      expect(bars[1]).toHaveStyle({ width: "96%" });
    });
  });

  it("最初は「もうすぐ達成」を開き、選んだタブの中身だけを出す", async () => {
    await renderRoot({
      soon: [{ member: no1, milestones: [milestone("hits", 8, 10)] }],
      grand: {
        ...empty.grand,
        challengers: [
          {
            stat: "wins",
            players: [{ member: no1, milestone: milestone("wins", 7, 10) }],
          },
        ],
      },
    });
    const getOpened = () => ({
      selected: screen
        .getAllByRole("tab", { selected: true })
        .map((tab) => tab.textContent),
      headings: screen
        .getAllByRole("heading", { level: 2 })
        .map((h) => h.textContent),
      links: within(screen.getByRole("tabpanel"))
        .getAllByRole("link")
        .map((link) => link.textContent?.trim()),
    });

    expect(screen.getAllByRole("tab").map((tab) => tab.textContent)).toEqual([
      "もうすぐ達成",
      "大記録",
    ]);
    const near = {
      selected: ["もうすぐ達成"],
      headings: ["チームの記録", "もうすぐ達成"],
      links: ["1選手A10 安打 あと 2 本"],
    };
    expect(getOpened()).toEqual(near);

    openTab("大記録");
    expect(getOpened()).toEqual({
      selected: ["大記録"],
      headings: ["チームの記録", "大記録"],
      links: ["選手A"],
    });

    openTab("もうすぐ達成");
    expect(getOpened()).toEqual(near);
  });

  it("出すものが無い一覧には、その旨を表示する", async () => {
    await renderRoot();

    expect(
      openTab("もうすぐ達成").getByText("もうすぐ届く節目はありません"),
    ).toBeInTheDocument();
    expect(getHeadings("もうすぐ達成")).toEqual([]);
    expect(
      openTab("大記録").getByText("まだ記録がありません"),
    ).toBeInTheDocument();
    expect(getHeadings("大記録")).toEqual([]);
    expect(getTeamCards()).toHaveLength(3);
  });
});
