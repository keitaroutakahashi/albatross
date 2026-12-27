/**
 * ts-league のページを取得する。
 * 取得先は環境変数 TS_LEAGUE_ORIGIN（例: https://example.com）と同じ origin の URL だけに限る。
 * ドメインをコードに書かず、別のホストへのアクセスや、リダイレクトでの遷移を防ぐ。
 */
const MAX_BYTES = 5 * 1024 * 1024;

const getOrigin = (): string => {
  const origin = process.env.TS_LEAGUE_ORIGIN;
  if (!origin) {
    throw new Error(
      "環境変数 TS_LEAGUE_ORIGIN が未設定です（.env.local に設定してください）",
    );
  }
  return new URL(origin).origin;
};

export const fetchTsLeaguePage = async (url: string): Promise<string> => {
  const target = new URL(url);
  if (target.origin !== getOrigin()) {
    throw new Error(
      `許可していない取得先です: ${target.origin}（TS_LEAGUE_ORIGIN と一致する URL のみ）`,
    );
  }

  // リダイレクトは辿らない（許可した origin の外へ出ないようにする）
  const response = await fetch(target, { redirect: "error" });
  if (!response.ok) {
    throw new Error(`取得に失敗しました: HTTP ${response.status}`);
  }

  const html = await response.text();
  if (Buffer.byteLength(html) > MAX_BYTES) {
    throw new Error("HTML が大きすぎます");
  }
  return html;
};
