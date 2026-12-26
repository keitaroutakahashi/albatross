import { formatWhip } from "@/app/_utils/stats/whip";

describe("formatWhip", () => {
  it("小数第2位まで四捨五入して表示する", () => {
    expect(formatWhip(1.236)).toBe("1.24");
  });

  it("1 未満でも先頭の 0 を落とさない", () => {
    expect(formatWhip(0.5)).toBe("0.50");
  });

  it("算出できないときは '-' を返す", () => {
    expect(formatWhip(null)).toBe("-");
  });
});
