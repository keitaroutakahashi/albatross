import { calculateWalksAllowedRate } from "@/app/_utils/stats/pitching-rate";

describe("calculateWalksAllowedRate", () => {
  it("アウト・被安打・四死球の合計を、対戦した打者とみなす", () => {
    expect(
      calculateWalksAllowedRate({ outs: 160, hitsAllowed: 54, walks: 81 }),
    ).toBeCloseTo(0.2746);
  });

  it("対戦した打者がいなければ null を返す", () => {
    expect(
      calculateWalksAllowedRate({ outs: 0, hitsAllowed: 0, walks: 0 }),
    ).toBeNull();
  });
});
