import { render, screen, within } from "@testing-library/react";
import type { MemberStatsResult } from "@/app/_features/members/api/get-member-stats";
import { summarizeBatting } from "@/app/_utils/stats/batting-summary";
import { summarizePitching } from "@/app/_utils/stats/pitching-summary";
import { KeyStats } from "@/app/(public)/members/[id]/_components/key-stats";

const noBatting = summarizeBatting([]);

const batting = {
  ...noBatting,
  plateAppearances: 47,
  atBats: 41,
  hits: 13,
  homeRuns: 2,
  rbi: 11,
  average: 13 / 41,
  onBasePercentage: 19 / 47,
  ops: 1.0234,
};

const pitching = {
  ...summarizePitching([]),
  games: 9,
  wins: 4,
  losses: 3,
  outs: 362,
  strikeouts: 58,
  era: 13.5,
  whip: 1.236,
};

const renderKeyStats = (
  stats: Pick<MemberStatsResult, "batting" | "pitching" | "stolenBases">,
) => render(<KeyStats stats={stats as MemberStatsResult} />);

const queryCard = (name: string) => screen.queryByRole("region", { name });

const readCard = (name: string) => {
  const card = within(screen.getByRole("region", { name }));
  const values = card.getAllByRole("definition");

  return card
    .getAllByRole("term")
    .map((term, i) => [term.textContent, values[i].textContent]);
};

describe("KeyStats", () => {
  it("登板のない選手には、打撃の指標だけを出す", () => {
    renderKeyStats({ batting, pitching: null, stolenBases: 5 });

    expect(readCard("打撃")).toEqual([
      ["打率", ".317"],
      ["OPS", "1.023"],
      ["打点", "11"],
      ["出塁率", ".404"],
      ["安打", "13"],
      ["本塁打", "2"],
      ["盗塁", "5"],
    ]);
    expect(queryCard("投手")).not.toBeInTheDocument();
  });

  it("登板のある選手には、投手の指標も出す", () => {
    renderKeyStats({ batting, pitching, stolenBases: 5 });

    expect(queryCard("打撃")).toBeInTheDocument();
    expect(readCard("投手")).toEqual([
      ["防御率", "13.50"],
      ["WHIP", "1.24"],
      ["奪三振", "58"],
      ["登板", "9"],
      ["勝", "4"],
      ["敗", "3"],
      ["投球回", "120.2"],
    ]);
  });

  it("打席のない投手には、投手の指標だけを出す", () => {
    renderKeyStats({ batting: noBatting, pitching, stolenBases: 0 });

    expect(queryCard("投手")).toBeInTheDocument();
    expect(queryCard("打撃")).not.toBeInTheDocument();
  });

  it("打席がなくても、盗塁があれば打撃の指標を出す", () => {
    renderKeyStats({ batting: noBatting, pitching: null, stolenBases: 2 });

    expect(readCard("打撃")).toEqual(
      expect.arrayContaining([
        ["打率", "-"],
        ["盗塁", "2"],
      ]),
    );
  });

  it("打席も登板もなければ、記録がないことを伝える", () => {
    renderKeyStats({ batting: noBatting, pitching: null, stolenBases: 0 });

    expect(screen.getByText("打撃・投手の記録がありません")).toBeVisible();
    expect(screen.queryByRole("region")).not.toBeInTheDocument();
  });

  it("算出できない値は '-' にする", () => {
    renderKeyStats({
      batting: { ...noBatting, plateAppearances: 1 },
      pitching: { ...pitching, outs: 0, era: null, whip: null },
      stolenBases: 0,
    });

    expect(readCard("打撃")).toEqual(
      expect.arrayContaining([
        ["打率", "-"],
        ["OPS", "-"],
        ["出塁率", "-"],
      ]),
    );
    expect(readCard("投手")).toEqual(
      expect.arrayContaining([
        ["防御率", "-"],
        ["WHIP", "-"],
      ]),
    );
  });
});
