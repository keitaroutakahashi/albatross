import { getCurrentStreaks } from "@/app/_utils/stats/streaks";
import type { AtBatResult } from "@/generated/prisma/enums";

const HIT: AtBatResult[] = ["single", "strikeout"];
const OUT: AtBatResult[] = ["groundOut"];

const countOf = (games: AtBatResult[][], type: "hit" | "onBase") =>
  getCurrentStreaks(games).find((s) => s.type === type)?.games ?? 0;

describe("getCurrentStreaks", () => {
  it("最後の試合からさかのぼって、続いている試合数を数える", () => {
    expect(getCurrentStreaks([HIT, OUT, HIT, HIT, HIT])).toEqual([
      { type: "hit", games: 3 },
    ]);
  });

  it("最後の試合で途切れていれば出さない", () => {
    expect(getCurrentStreaks([HIT, HIT, HIT, OUT])).toEqual([]);
  });

  it("1 試合だけなら出さない", () => {
    expect(getCurrentStreaks([OUT, HIT])).toEqual([]);
  });

  it("出塁の方が長く続いていれば、両方を出す", () => {
    expect(getCurrentStreaks([["walk", "strikeout"], HIT, HIT])).toEqual([
      { type: "hit", games: 2 },
      { type: "onBase", games: 3 },
    ]);
  });

  it("出場が無ければ何も出さない", () => {
    expect(getCurrentStreaks([])).toEqual([]);
  });

  // 前後の 2 試合（安打あり）に挟んだ試合の影響を見る。
  // 維持なら 2、+1 なら 3、途切れるなら最後の 1 試合だけになり表示されない（0）
  it.each<{
    name: string;
    results: AtBatResult[];
    hit: number;
    onBase: number;
  }>([
    { name: "打席なし", results: [], hit: 2, onBase: 2 },
    { name: "犠打だけ", results: ["sacrificeHit"], hit: 2, onBase: 2 },
    { name: "四球だけ", results: ["walk"], hit: 2, onBase: 3 },
    {
      name: "死球と犠打",
      results: ["hitByPitch", "sacrificeHit"],
      hit: 2,
      onBase: 3,
    },
    { name: "四球と凡退", results: ["walk", "flyOut"], hit: 0, onBase: 3 },
    {
      name: "四球と犠飛",
      results: ["walk", "sacrificeFly"],
      hit: 0,
      onBase: 3,
    },
    { name: "犠飛だけ", results: ["sacrificeFly"], hit: 0, onBase: 0 },
    { name: "失策での出塁だけ", results: ["error"], hit: 0, onBase: 0 },
    { name: "野選だけ", results: ["fieldersChoice"], hit: 0, onBase: 0 },
    { name: "三振だけ", results: ["strikeout"], hit: 0, onBase: 0 },
    {
      name: "犠打と凡退",
      results: ["sacrificeHit", "lineOut"],
      hit: 0,
      onBase: 0,
    },
  ])("$name の試合を挟んだときの連続記録", ({ results, hit, onBase }) => {
    const games = [HIT, results, HIT];

    expect(countOf(games, "hit")).toBe(hit);
    // 安打と同じ試合数のときは安打だけが返る
    expect(Math.max(countOf(games, "onBase"), countOf(games, "hit"))).toBe(
      onBase,
    );
  });
});
