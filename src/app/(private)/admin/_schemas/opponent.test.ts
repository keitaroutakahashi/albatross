import { opponentSchema } from "@/app/(private)/admin/_schemas/opponent";

const parse = (tsLeagueUrl: string) =>
  opponentSchema.safeParse({ name: "相手", tsLeagueUrl });

describe("opponentSchema", () => {
  it("ts-league の URL は、未入力なら null にする", () => {
    expect(parse("").data).toEqual({ name: "相手", tsLeagueUrl: null });
  });

  it("チームページの URL を受け付ける", () => {
    const url = "https://example.com/team/sample/";
    expect(parse(url).data?.tsLeagueUrl).toBe(url);
  });

  it("http(s) 以外と、チームページではない URL はエラーにする", () => {
    for (const url of [
      "foo",
      "javascript:alert(1)",
      "https://example.com/",
      "https://example.com/team/sample/lg.php",
    ]) {
      expect(parse(url).success).toBe(false);
    }
  });
});
