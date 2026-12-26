import {
  act,
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/react";
import { renderToString } from "react-dom/server";
import { fetchMyStats } from "@/app/_actions/fetch-my-stats";
import type { MyStatsResult } from "@/app/_features/members/api/get-my-stats";
import { MyPage } from "@/app/(public)/_components/my-page/my-page";
import { MY_MEMBER_ID_KEY } from "@/app/(public)/_components/my-page/use-my-member-id";

vi.mock("@/app/_actions/fetch-my-stats", () => ({ fetchMyStats: vi.fn() }));

const members = [
  { id: 1, name: "田中", uniformNumber: "8" },
  { id: 2, name: "鈴木", uniformNumber: "24" },
];

const stats = (overrides: Partial<MyStatsResult> = {}): MyStatsResult => ({
  season: "2026",
  batting: { average: 0.4, homeRuns: 2, rbi: 9 },
  stolenBases: 3,
  pitching: null,
  recentGames: [],
  records: { achievement: null, streaks: [], upcoming: [] },
  ...overrides,
});

const tanakaStats = stats();
const suzukiStats = stats({ batting: { average: 0.125, homeRuns: 0, rbi: 1 } });

const mockStatsByMember = () =>
  vi
    .mocked(fetchMyStats)
    .mockImplementation(async (id) => (id === 1 ? tanakaStats : suzukiStats));

const save = (value: string) => localStorage.setItem(MY_MEMBER_ID_KEY, value);
const savedValue = () => localStorage.getItem(MY_MEMBER_ID_KEY);

const queryBar = () =>
  screen.queryByRole("button", { name: /自分の成績をトップに表示/ });
const openPicker = (name: RegExp) => {
  fireEvent.click(screen.getByRole("button", { name }));
  return within(screen.getByRole("dialog", { name: "名前を選ぶ" }));
};

const numberOf = (label: string) =>
  screen.getByText(label, { selector: "dt" }).parentElement?.querySelector("dd")
    ?.textContent;

// Drawer は閉じるアニメーションの終わりを待って外れるが、jsdom では終わらない
beforeAll(() => {
  const style = document.createElement("style");
  style.textContent = "* { animation-name: none !important; }";
  document.head.append(style);
});

beforeEach(() => {
  localStorage.clear();
});

describe("まだ選んでいないとき", () => {
  it("入口の帯だけを出し、成績は取得しない", () => {
    render(<MyPage members={members} />);

    expect(queryBar()).toBeInTheDocument();
    expect(screen.queryByText("MY STATS")).not.toBeInTheDocument();
    expect(fetchMyStats).not.toHaveBeenCalled();
  });

  it("名前を選ぶと、端末に保存してその選手の成績を出す", async () => {
    mockStatsByMember();
    render(<MyPage members={members} />);

    const picker = openPicker(/自分の成績をトップに表示/);
    fireEvent.click(picker.getByRole("button", { name: /鈴木/ }));

    expect(savedValue()).toBe("2");
    expect(
      await screen.findByRole("heading", { name: /鈴木/ }),
    ).toBeInTheDocument();
    await waitFor(() => expect(numberOf("打率")).toBe(".125"));
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(queryBar()).not.toBeInTheDocument();
  });

  it("選び終えたら、消えた帯の代わりに「選び直す」へフォーカスを戻す", async () => {
    mockStatsByMember();
    render(<MyPage members={members} />);

    const picker = openPicker(/自分の成績をトップに表示/);
    fireEvent.click(picker.getByRole("button", { name: /鈴木/ }));

    await waitFor(() =>
      expect(screen.getByRole("button", { name: "選び直す" })).toHaveFocus(),
    );
  });

  it("Drawer を開くとフォーカスが中に移り、解除のボタンは出ない", () => {
    render(<MyPage members={members} />);

    const picker = openPicker(/自分の成績をトップに表示/);

    expect(screen.getByRole("dialog")).toContainElement(
      document.activeElement as HTMLElement,
    );
    expect(
      picker.queryByRole("button", { name: "選択を解除" }),
    ).not.toBeInTheDocument();
  });

  it.each(["99", "田中", ""])(
    "一覧に無い ID や壊れた値 %j が残っていても、選んでいない扱いにする",
    (value) => {
      save(value);

      render(<MyPage members={members} />);

      expect(queryBar()).toBeInTheDocument();
      expect(fetchMyStats).not.toHaveBeenCalled();
    },
  );

  it("localStorage を使えない環境でも、帯を出したまま動き続ける", () => {
    vi.spyOn(window, "localStorage", "get").mockImplementation(() => {
      throw new DOMException("denied", "SecurityError");
    });
    render(<MyPage members={members} />);

    const picker = openPicker(/自分の成績をトップに表示/);
    fireEvent.click(picker.getByRole("button", { name: /田中/ }));

    expect(queryBar()).toBeInTheDocument();
  });
});

describe("選んであるとき", () => {
  beforeEach(() => save("1"));

  it("選ばなくても、保存した選手の今シーズンの成績を出す", async () => {
    mockStatsByMember();

    render(<MyPage members={members} />);

    expect(await screen.findByText("2026年度シーズン / 公式戦")).toBeVisible();
    expect(fetchMyStats).toHaveBeenCalledWith(1);
    expect(screen.getByRole("heading", { name: /田中/ })).toHaveTextContent(
      "8田中",
    );
    expect(numberOf("打率")).toBe(".400");
    expect(numberOf("本塁打")).toBe("2");
    expect(numberOf("打点")).toBe("9");
    expect(numberOf("盗塁")).toBe("3");
    expect(
      screen.getByRole("link", { name: "自分の成績を詳しく見る" }),
    ).toHaveAttribute("href", "/members/1");
    expect(queryBar()).not.toBeInTheDocument();
  });

  it("読み込み中も、誰の成績かと「選び直す」は出しておく", () => {
    vi.mocked(fetchMyStats).mockReturnValue(new Promise(() => {}));

    render(<MyPage members={members} />);

    expect(screen.getByRole("status")).toHaveTextContent("読み込み中");
    expect(screen.getByRole("heading", { name: /田中/ })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "選び直す" })).toBeEnabled();
  });

  it("登板が無い選手には、投手成績を出さない", async () => {
    mockStatsByMember();

    render(<MyPage members={members} />);

    await waitFor(() => expect(numberOf("打率")).toBe(".400"));
    expect(screen.queryByText("防御率")).not.toBeInTheDocument();
  });

  it("登板がある選手には、投手成績も出す", async () => {
    vi.mocked(fetchMyStats).mockResolvedValue(
      stats({
        pitching: { era: 2.1, wins: 3, losses: 1, outs: 16, strikeouts: 12 },
      }),
    );

    render(<MyPage members={members} />);

    await waitFor(() => expect(numberOf("防御率")).toBe("2.10"));
    expect(numberOf("勝敗")).toBe("3-1");
    // 16 アウト = 5 回と 1/3
    expect(numberOf("投球回")).toBe("5.1");
    expect(numberOf("奪三振")).toBe("12");
  });

  it("節目と連続記録を出す", async () => {
    vi.mocked(fetchMyStats).mockResolvedValue(
      stats({
        records: {
          achievement: null,
          streaks: [{ type: "hit", games: 4 }],
          upcoming: [],
        },
      }),
    );

    render(<MyPage members={members} />);

    expect(await screen.findByText("4 試合連続安打中")).toBeInTheDocument();
  });

  it("選び直すと、今の選択が分かる一覧から別の選手に替えられる", async () => {
    mockStatsByMember();
    render(<MyPage members={members} />);
    await waitFor(() => expect(numberOf("打率")).toBe(".400"));

    const picker = openPicker(/選び直す/);
    const tanaka = picker.getByRole("button", { name: /田中/ });
    const suzuki = picker.getByRole("button", { name: /鈴木/ });
    expect(tanaka).toHaveAttribute("aria-pressed", "true");
    expect(suzuki).toHaveAttribute("aria-pressed", "false");
    fireEvent.click(suzuki);

    expect(savedValue()).toBe("2");
    await waitFor(() => expect(numberOf("打率")).toBe(".125"));
    expect(screen.getByRole("heading", { name: /鈴木/ })).toBeInTheDocument();
    expect(
      screen.queryByRole("heading", { name: /田中/ }),
    ).not.toBeInTheDocument();
  });

  it("解除すると、保存した値を消して帯に戻す", async () => {
    mockStatsByMember();
    render(<MyPage members={members} />);
    await waitFor(() => expect(numberOf("打率")).toBe(".400"));

    const picker = openPicker(/選び直す/);
    fireEvent.click(picker.getByRole("button", { name: "選択を解除" }));

    expect(savedValue()).toBeNull();
    expect(
      await screen.findByRole("button", { name: /自分の成績をトップに表示/ }),
    ).toBeInTheDocument();
    expect(screen.queryByText("MY STATS")).not.toBeInTheDocument();
  });

  it("選び直したあとに届いた、前の選手の成績は出さない", async () => {
    const tanaka = Promise.withResolvers<MyStatsResult>();
    const suzuki = Promise.withResolvers<MyStatsResult>();
    vi.mocked(fetchMyStats).mockImplementation((id) =>
      id === 1 ? tanaka.promise : suzuki.promise,
    );
    render(<MyPage members={members} />);

    const picker = openPicker(/選び直す/);
    fireEvent.click(picker.getByRole("button", { name: /鈴木/ }));
    await act(async () => tanaka.resolve(tanakaStats));

    expect(screen.getByRole("heading", { name: /鈴木/ })).toBeInTheDocument();
    expect(screen.getByRole("status")).toHaveTextContent("読み込み中");

    await act(async () => suzuki.resolve(suzukiStats));
    expect(numberOf("打率")).toBe(".125");
  });

  it("読み込めなかったら、もう一度読み込める", async () => {
    vi.mocked(fetchMyStats)
      .mockRejectedValueOnce(new Error("network"))
      .mockResolvedValueOnce(tanakaStats);
    render(<MyPage members={members} />);

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "成績を読み込めませんでした",
    );
    expect(screen.getByRole("heading", { name: /田中/ })).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "選び直す" }),
    ).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "もう一度読み込む" }));

    await waitFor(() => expect(numberOf("打率")).toBe(".400"));
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  });
});

describe("起動前の HTML", () => {
  const renderHtml = () => renderToString(<MyPage members={members} />);

  /** HTML の解析中にブラウザが動かすのと同じように、中のスクリプトを動かす */
  const runInlineScript = () => {
    const template = document.createElement("template");
    template.innerHTML = renderHtml();
    const script = document.createElement("script");
    script.textContent =
      template.content.querySelector("script")?.textContent ?? "";
    document.head.append(script);
    script.remove();
  };

  afterEach(() => {
    document.documentElement.removeAttribute("data-my-member");
  });

  it("保存した値はまだ分からないため、帯とスケルトンの両方を入れる", () => {
    save("1");

    const html = renderHtml();

    expect(html).toContain("自分の成績をトップに表示");
    expect(html).toContain("読み込み中");
  });

  it("保存した値があれば、html に印を付ける", () => {
    save("1");

    runInlineScript();

    expect(document.documentElement).toHaveAttribute("data-my-member");
  });

  it("保存した値が無ければ、html に印を付けない", () => {
    runInlineScript();

    expect(document.documentElement).not.toHaveAttribute("data-my-member");
  });

  it.each(["99", "abc", ""])(
    "一覧に無い選手や壊れた値（%j）なら、html に印を付けない",
    (value) => {
      save(value);

      runInlineScript();

      expect(document.documentElement).not.toHaveAttribute("data-my-member");
    },
  );

  it("起動すると、保存した選手の成績に置き換わる", async () => {
    save("1");
    mockStatsByMember();
    const consoleError = vi.spyOn(console, "error");
    const container = document.createElement("div");
    document.body.append(container);
    container.innerHTML = renderHtml();

    render(<MyPage members={members} />, { container, hydrate: true });

    await waitFor(() => expect(numberOf("打率")).toBe(".400"));
    expect(queryBar()).not.toBeInTheDocument();
    expect(consoleError).not.toHaveBeenCalled();
  });
});
