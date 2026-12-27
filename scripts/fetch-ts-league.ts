/**
 * ts-league の試合結果ページを取得して HTML を保存する。取得先の制限は ts-league/fetch-page.ts を参照。
 *
 *   # .env.local に TS_LEAGUE_ORIGIN を設定しておく
 *   pnpm game:fetch '<試合結果ページの URL>' game.html
 */
import { writeFileSync } from "node:fs";
import { config } from "dotenv";
import { fetchTsLeaguePage } from "./ts-league/fetch-page";

config({ path: ".env.local" });

const [url, outPath] = process.argv.slice(2);
if (!url || !outPath) {
  console.error("使い方: pnpm game:fetch <URL> <out.html>");
  process.exit(1);
}

try {
  const html = await fetchTsLeaguePage(url);
  writeFileSync(outPath, html);
  console.log(`${Buffer.byteLength(html)} bytes -> ${outPath}`);
} catch (error) {
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
}
