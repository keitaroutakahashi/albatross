import {
  formatAmount,
  formatAmountText,
  formatMilestone,
  formatTarget,
} from "@/app/_features/records/utils/milestone-label";
import type { MilestoneStat, RecordStat } from "@/app/_utils/stats/milestones";

describe("formatMilestone", () => {
  it.each<[MilestoneStat, string]>([
    ["hits", "初安打"],
    ["doubles", "初二塁打"],
    ["homeRuns", "初本塁打"],
    ["rbi", "初打点"],
    ["stolenBases", "初盗塁"],
    ["wins", "初勝利"],
    ["strikeouts", "初奪三振"],
  ])("最初の %s は「%s」と呼ぶ", (stat, label) => {
    expect(formatMilestone({ stat, target: 1 })).toBe(label);
  });

  it.each<[RecordStat, number, string]>([
    ["hits", 10, "通算 10 安打"],
    ["doubles", 10, "通算 10 二塁打"],
    ["homeRuns", 10, "通算 10 本塁打"],
    ["rbi", 10, "通算 10 打点"],
    ["stolenBases", 10, "通算 10 盗塁"],
    ["wins", 5, "通算 5 勝"],
    ["strikeouts", 10, "通算 10 奪三振"],
    ["outs", 150, "通算 50 投球回"],
    ["games", 10, "通算 10 試合出場"],
    ["runs", 200, "通算 200 得点"],
  ])("%s の %i は「%s」と呼ぶ", (stat, target, label) => {
    expect(formatMilestone({ stat, target })).toBe(label);
  });
});

describe("formatTarget", () => {
  it.each<[RecordStat, number, string]>([
    ["hits", 20, "20 安打"],
    ["wins", 5, "5 勝"],
    ["outs", 150, "50 投球回"],
  ])("%s の %i は、通算を付けずに「%s」と呼ぶ", (stat, target, label) => {
    expect(formatTarget({ stat, target })).toBe(label);
  });
});

describe("formatAmountText", () => {
  it.each<[RecordStat, number, string]>([
    ["hits", 2, "2 本"],
    ["outs", 2, "2/3 回"],
    ["outs", 8, "2 回 2/3"],
  ])("%s の %i は「%s」と書く", (stat, amount, text) => {
    expect(formatAmountText(stat, amount)).toBe(text);
  });
});

describe("formatAmount", () => {
  it.each<[RecordStat, string]>([
    ["hits", "本"],
    ["doubles", "本"],
    ["homeRuns", "本"],
    ["rbi", "打点"],
    ["stolenBases", "個"],
    ["wins", "勝"],
    ["strikeouts", "個"],
    ["games", "試合"],
    ["runs", "点"],
  ])("%s の数を、数と単位（%s）に分ける", (stat, unit) => {
    expect(formatAmount(stat, 2)).toEqual({ value: "2", unit });
  });

  it.each([
    { outs: 9, value: "3", unit: "回" },
    { outs: 11, value: "3", unit: "回 2/3" },
    { outs: 2, value: "2/3", unit: "回" },
  ])("$outs アウトは $value $unit と書く", ({ outs, value, unit }) => {
    expect(formatAmount("outs", outs)).toEqual({ value, unit });
  });
});
