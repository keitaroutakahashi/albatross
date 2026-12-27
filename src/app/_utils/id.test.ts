import { parseId } from "@/app/_utils/id";

describe("parseId", () => {
  it.each([
    ["1", 1],
    ["2147483647", 2147483647],
  ])("DB の ID として使える値（%s）は、数値にする", (value, expected) => {
    expect(parseId(value)).toBe(expected);
  });

  it.each(["", "abc", "1abc", "0", "-1", "1.5", "2147483648", "99999999999"])(
    "ID にならない値（%s）は、DB に渡さず 404 にする",
    (value) => {
      expect(() => parseId(value)).toThrow("NEXT_HTTP_ERROR_FALLBACK;404");
    },
  );
});
