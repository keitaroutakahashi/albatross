import { parseTeamGames, parseTeamName, parseTeamPlayers } from "./parse-team";

type Row = {
  result: string;
  date?: string;
  score?: string;
  pitchers?: string[];
};

const gameRow = ({
  result,
  date = "2026年10月17日",
  score = "4　-　4",
  pitchers = [],
}: Row) => `
  <tr><td>1</td><td><span>${result}</span></td>
  <td>${date} (土)<br />球場</td>
  <td><a href="/team/other/"><img></a><br />相手 チーム</td>
  <td><span>${score}</span><br />13：00～</td>
  <td><ul>${pitchers.map((p) => `<li><a href="/m">${p}</a>120 view</li>`).join("")}</ul></td>
  <td>詳細</td></tr>`;

const gamesPage = (
  rows: Row[],
  standing: { games: number; runsFor: number; runsAgainst: number },
) => `
  <table class="graph"><tr><th colspan="3">順位表</th></tr>
  <tr><td></td><td><a href="/team/other/">別の チーム</a></td><td></td>
  <td>9</td><td>0</td><td>9</td><td>0</td><td>0</td><td>99</td><td>1</td></tr>
  <tr><td></td><td><a href="/team/target/">対象 チーム</a></td><td></td>
  <td>${standing.games}</td><td>0</td><td>0</td><td>0</td><td>0</td>
  <td>${standing.runsFor}</td><td>${standing.runsAgainst}</td></tr></table>
  <table class="lgTdl4"><tr><th>回</th></tr>${rows.map(gameRow).join("")}</table>`;

const target = { slug: "target", season: 2026 };

describe("parseTeamGames", () => {
  it("スコアの左右に関係なく、勝敗から自チームの得点を決める", () => {
    const html = gamesPage(
      [
        { result: "【勝】", score: "2　-　13" },
        { result: "【敗】", score: "13　-　1" },
        { result: "【引】", score: "4　-　4" },
      ],
      { games: 3, runsFor: 18, runsAgainst: 19 },
    );
    expect(
      parseTeamGames(html, target).map((g) => [g.runsFor, g.runsAgainst]),
    ).toEqual([
      [13, 2],
      [1, 13],
      [4, 4],
    ]);
  });

  it("日付・相手・登板した投手を読む", () => {
    const html = gamesPage(
      [{ result: "【引】", pitchers: ["投手(6)", "投手(33)"] }],
      { games: 1, runsFor: 4, runsAgainst: 4 },
    );
    expect(parseTeamGames(html, target)[0]).toMatchObject({
      date: "2026-10-17",
      opponent: "相手 チーム",
      opponentSlug: "other",
      pitchers: ["投手(6)", "投手(33)"],
    });
  });

  it("中止の試合と、まだ行われていない試合は読まない", () => {
    const html = gamesPage(
      [
        { result: "中止", score: "-" },
        { result: "", score: "-" },
        { result: "【勝】", score: "5　-　3" },
      ],
      { games: 1, runsFor: 5, runsAgainst: 3 },
    );
    expect(parseTeamGames(html, target)).toHaveLength(1);
  });

  it("参加していない年は空の配列を返す", () => {
    const html = `<table class="lgTdl4"><tr><th>回</th></tr>
      <tr><td colspan="7">リーグ戦のデータがありません。</td></tr></table>`;
    expect(parseTeamGames(html, target)).toEqual([]);
  });

  it("読んだ試合の合計が順位表と合わなければ止める", () => {
    const html = gamesPage([{ result: "【勝】", score: "5　-　3" }], {
      games: 2,
      runsFor: 10,
      runsAgainst: 3,
    });
    expect(() => parseTeamGames(html, target)).toThrow("順位表と合いません");
  });

  it("勝敗とスコアが食い違うときと、別の年の試合が混ざるときは止める", () => {
    const standing = { games: 1, runsFor: 4, runsAgainst: 4 };
    expect(() =>
      parseTeamGames(gamesPage([{ result: "【勝】" }], standing), target),
    ).toThrow("勝敗とスコアが合いません");
    expect(() =>
      parseTeamGames(
        gamesPage([{ result: "【引】", date: "2025年10月17日" }], standing),
        target,
      ),
    ).toThrow("別の年の試合");
  });
});

describe("parseTeamName", () => {
  it("順位表から対象のチーム名を読む", () => {
    const html = gamesPage([], { games: 0, runsFor: 0, runsAgainst: 0 });
    expect(parseTeamName(html, "target")).toBe("対象 チーム");
    expect(parseTeamName(html, "unknown")).toBeNull();
  });
});

const table = (headers: string[], cells: string[]) => `
  <table class="lgTdl10"><thead><tr>${headers.map((h) => `<th>${[...h].join("<br>")}</th>`).join("")}</tr></thead>
  <tbody><tr>${cells.map((c) => `<td>${c}</td>`).join("")}</tr></tbody></table>`;

const BATTING =
  "名前 試合 打席数 打数 安打 二塁打 三塁打 本塁打 打点 盗塁 四球 死球 三振".split(
    " ",
  );
const PITCHING =
  "名前 試合 投球回 被安打 奪三振 与四球 与死球 失点 自責点".split(" ");
const player = '<a href="/m">選手(15)</a>610 view';

const playersPage = (innings = "15(2)") => `
  <h2>2026年 打者成績一覧(全試合にて集計)</h2>
  ${table(BATTING, [player, "10", "28", "26", "14", "7", "0", "1", "9", "4", "0", "1", "1"])}
  ${table(["名前", "打席数"], ["チーム", "203"])}
  ${table(PITCHING, [player, "8", innings, "10", "10", "5", "1", "8", "6"])}`;

describe("parseTeamPlayers", () => {
  it("選手の打撃成績と投手成績を読み、チーム合計の行は読まない", () => {
    const { batters, pitchers } = parseTeamPlayers(playersPage(), 2026);
    expect(batters).toHaveLength(1);
    expect(batters[0]).toMatchObject({
      name: "選手(15)",
      plateAppearances: 28,
      hits: 14,
      doubles: 7,
      stolenBases: 4,
    });
    expect(pitchers).toHaveLength(1);
    expect(pitchers[0]).toMatchObject({ outs: 47, strikeouts: 10, runs: 8 });
  });

  it("まだ成績が無い年は、選手がいないとみなす", () => {
    const empty = (headers: string[]) =>
      table(headers, []).replace(
        "<tr></tr>",
        `<tr><td colspan="${headers.length}">該当の選手情報はありません。</td></tr>`,
      );
    const html = `<h2>2027年 打者成績一覧(全試合にて集計)</h2>
      ${empty(BATTING)}${empty(PITCHING)}`;
    expect(parseTeamPlayers(html, 2027)).toEqual({
      batters: [],
      pitchers: [],
    });
  });

  it("別の年のページと、読めない投球回では止める", () => {
    expect(() => parseTeamPlayers(playersPage(), 2025)).toThrow(
      "2025 年の個人成績ではありません",
    );
    expect(() => parseTeamPlayers(playersPage("15回"), 2026)).toThrow(
      "投球回を読めません",
    );
  });
});
