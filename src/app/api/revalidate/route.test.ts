import { revalidatePath } from "next/cache";
import { POST } from "@/app/api/revalidate/route";

vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));

const post = (authorization?: string) =>
  POST(
    new Request("https://example.com/api/revalidate", {
      method: "POST",
      headers: authorization === undefined ? {} : { authorization },
    }),
  );

describe("POST /api/revalidate", () => {
  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it("合言葉が合えば、すべてのページを作り直す", () => {
    vi.stubEnv("REVALIDATE_SECRET", "secret");

    expect(post("Bearer secret").status).toBe(204);
    expect(revalidatePath).toHaveBeenCalledExactlyOnceWith("/", "layout");
  });

  it.each([
    ["違う合言葉", "Bearer wrong"],
    ["前方だけ一致する合言葉", "Bearer secre"],
    ["空の合言葉", "Bearer "],
    ["Bearer が無い", "secret"],
    ["ヘッダーが無い", undefined],
  ])("%sなら拒否し、作り直さない", (_, authorization) => {
    vi.stubEnv("REVALIDATE_SECRET", "secret");

    expect(post(authorization).status).toBe(401);
    expect(revalidatePath).not.toHaveBeenCalled();
  });

  it.each([
    ["未設定", undefined],
    ["空", ""],
  ])("環境変数が%sなら、空や undefined の合言葉でも拒否する", (_, secret) => {
    vi.stubEnv("REVALIDATE_SECRET", secret);

    expect(post("Bearer ").status).toBe(401);
    expect(post("Bearer undefined").status).toBe(401);
    expect(revalidatePath).not.toHaveBeenCalled();
  });
});
