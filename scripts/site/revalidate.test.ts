import { reflectToSite, requestRevalidate } from "./revalidate";

const fetchMock = vi.fn<typeof fetch>();

beforeEach(() => {
  vi.stubGlobal("fetch", fetchMock);
  vi.stubEnv("NODE_ENV", "production");
  vi.stubEnv("WEBAUTHN_ORIGIN", "https://example.com");
  vi.stubEnv("WEBAUTHN_RP_ID", "example.com");
  vi.stubEnv("REVALIDATE_SECRET", "secret");
  fetchMock.mockResolvedValue(new Response(null, { status: 204 }));
});

afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});

describe("requestRevalidate", () => {
  it("サイトの受け口に、合言葉を付けて POST する", async () => {
    await requestRevalidate();

    const [url, init] = fetchMock.mock.calls[0] ?? [];
    expect(String(url)).toBe("https://example.com/api/revalidate");
    expect(init).toMatchObject({
      method: "POST",
      headers: { authorization: "Bearer secret" },
      redirect: "error",
      signal: expect.any(AbortSignal),
    });
  });

  it("拒否されたら例外を投げる", async () => {
    fetchMock.mockResolvedValue(new Response(null, { status: 401 }));

    await expect(requestRevalidate()).rejects.toThrow("HTTP 401");
  });

  it("合言葉が未設定なら、送らずに例外を投げる", async () => {
    vi.stubEnv("REVALIDATE_SECRET", "");

    await expect(requestRevalidate()).rejects.toThrow("REVALIDATE_SECRET");
    expect(fetchMock).not.toHaveBeenCalled();
  });
});

describe("reflectToSite", () => {
  it("本番以外では送らない", async () => {
    vi.stubEnv("NODE_ENV", "development");

    await reflectToSite();

    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("失敗しても例外を投げず、保存済みであることと手動の方法を伝える", async () => {
    const error = vi.spyOn(console, "error").mockImplementation(() => {});
    fetchMock.mockRejectedValue(
      new Error("fetch failed", { cause: new Error("ECONNREFUSED") }),
    );

    await expect(reflectToSite()).resolves.toBeUndefined();

    const message = error.mock.calls.flat().join("\n");
    expect(message).toContain("fetch failed: ECONNREFUSED");
    expect(message).toContain("DB への保存は済んでいます");
    expect(message).toContain("pnpm site:revalidate:production");
  });
});
