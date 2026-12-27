/**
 * ts-league のチームページ（リーグ成績 lg.php・個人成績 scoreof.php）の HTML を読む。
 * ページの内容は外部の入力なので、想定と違う形なら推測で補わずに止める
 */
import { JSDOM } from "jsdom";

export type TeamGame = {
  /** JST の試合日 (YYYY-MM-DD) */
  date: string;
  season: number;
  opponent: string;
  /** 相手の URL の名前（/team/<slug>/）。リンクが無ければ null */
  opponentSlug: string | null;
  runsFor: number;
  runsAgainst: number;
  /** 登板した投手（ページに出る順） */
  pitchers: string[];
};

export type TeamBatter = {
  /** 例: 山田(15) */
  name: string;
  games: number;
  plateAppearances: number;
  atBats: number;
  hits: number;
  doubles: number;
  triples: number;
  homeRuns: number;
  rbi: number;
  stolenBases: number;
  walks: number;
  hitByPitches: number;
  strikeouts: number;
};

export type TeamPitcher = {
  name: string;
  games: number;
  outs: number;
  strikeouts: number;
  walks: number;
  hitByPitches: number;
  hitsAllowed: number;
  runs: number;
  earnedRuns: number;
};

export type TeamPlayers = { batters: TeamBatter[]; pitchers: TeamPitcher[] };

const text = (el: Element | null | undefined) =>
  (el?.textContent ?? "").replace(/\s+/g, "");

const toInt = (value: string | undefined, what: string): number => {
  if (!value || !/^-?\d+$/.test(value)) {
    throw new Error(`${what} が数値ではありません: "${value ?? ""}"`);
  }
  return Number(value);
};

/** 成績が無い年の表は、「…ありません。」と書かれた 1 セルの行だけになる */
const isEmptyNotice = (row: HTMLTableRowElement) =>
  row.cells.length === 1 && text(row.cells[0]).endsWith("ありません。");

const parseHtml = (html: string) => new JSDOM(html).window.document;

const slugOf = (el: Element | undefined): string | null =>
  el
    ?.querySelector('a[href^="/team/"]')
    ?.getAttribute("href")
    ?.match(/^\/team\/([^/]+)\//)?.[1] ?? null;

const sum = (values: number[]) => values.reduce((total, v) => total + v, 0);

/** 見出しの文字から列の値を引けるようにする（見出しは 1 文字ずつ改行されている） */
const readRows = (table: HTMLTableElement): Record<string, string>[] => {
  const [header, ...rows] = [...table.rows];
  const keys = [...(header?.cells ?? [])].map((c) => text(c));
  return rows
    .filter((row) => !isEmptyNotice(row))
    .map((row) => {
      if (row.cells.length !== keys.length) {
        throw new Error(
          `表の列数が見出しと合いません: ${row.cells.length} / ${keys.length}`,
        );
      }
      return Object.fromEntries(
        keys.map((key, i) => {
          const cell = row.cells[i];
          // 選手名の後に閲覧数が続くため、名前はリンクの文字だけを読む
          return [
            key,
            key === "名前" ? text(cell?.querySelector("a")) : text(cell),
          ];
        }),
      );
    });
};

/** スコアの欄から 2 つの得点を読む。直後に開始時刻が続くため、改行で区切ってから読む */
const parseScore = (cell: HTMLTableCellElement | undefined) => {
  const [score = ""] = (cell?.innerHTML ?? "").split(/<br\s*\/?>/i);
  const m = score.replace(/<[^>]*>|\s/g, "").match(/^(\d+)-(\d+)$/);
  return m ? ([Number(m[1]), Number(m[2])] as const) : null;
};

const findStanding = (document: Document, slug: string) =>
  [...document.querySelectorAll("table.graph tr")].find(
    (row) => slugOf(row) === slug,
  );

/** リーグ成績のページの順位表から、チーム名を読む。その年に参加していなければ null */
export const parseTeamName = (html: string, slug: string): string | null =>
  findStanding(parseHtml(html), slug)
    ?.querySelectorAll("td")[1]
    ?.textContent?.replace(/\s+/g, " ")
    .trim() ?? null;

/**
 * リーグ成績のページから、終わった試合を読む。その年に参加していなければ空の配列を返す。
 * 読んだ試合の合計が、同じページの順位表の値と合わなければ止める
 */
export const parseTeamGames = (
  html: string,
  { slug, season }: { slug: string; season: number },
): TeamGame[] => {
  const document = parseHtml(html);
  const table = document.querySelector<HTMLTableElement>("table.lgTdl4");
  const games: TeamGame[] = [];

  for (const row of table ? [...table.rows].slice(1) : []) {
    if (isEmptyNotice(row)) continue;
    const cells = [...row.cells];
    const result = text(cells[1]);
    if (result === "中止") continue;

    const dateText = text(cells[2]);
    const d = dateText.match(/^(\d{4})年(\d{2})月(\d{2})日/);
    if (!d) throw new Error(`試合の日付を読めません: ${dateText}`);
    const date = `${d[1]}-${d[2]}-${d[3]}`;
    if (Number(d[1]) !== season) {
      throw new Error(`${season} 年のページに別の年の試合があります: ${date}`);
    }

    // 勝敗が空の行は、まだ行われていない試合
    if (result === "") continue;
    const score = parseScore(cells[4]);
    if (!score) throw new Error(`${date} のスコアを読めません`);
    const high = Math.max(...score);
    const low = Math.min(...score);

    // スコアは自チームが左とは限らないため、勝敗から向きを決める
    const won = result.includes("勝");
    const lost = result.includes("敗");
    const drawn = result.includes("引");
    if (Number(won) + Number(lost) + Number(drawn) !== 1) {
      throw new Error(`${date} の勝敗を読めません: ${result}`);
    }
    if (drawn !== (high === low)) {
      throw new Error(`${date} の勝敗とスコアが合いません: ${result}`);
    }

    games.push({
      date,
      season,
      opponent: (cells[3]?.textContent ?? "").replace(/\s+/g, " ").trim(),
      opponentSlug: slugOf(cells[3]),
      runsFor: lost ? low : high,
      runsAgainst: lost ? high : low,
      pitchers: [...(cells[5]?.querySelectorAll("a") ?? [])]
        .map((a) => text(a))
        .filter((name) => name !== ""),
    });
  }

  const standing = findStanding(document, slug);
  if (!standing) {
    if (games.length > 0) throw new Error("順位表に対象のチームがありません");
    return games;
  }
  // 列は 順位・チーム名・所在地・試合数・雨天中止・勝数・負数・引分・総得点・総失点・総得失差・勝点
  const standingCells = [...standing.querySelectorAll("td")].map((c) =>
    text(c),
  );
  const official = {
    games: toInt(standingCells[3], "順位表の試合数"),
    runsFor: toInt(standingCells[8], "順位表の総得点"),
    runsAgainst: toInt(standingCells[9], "順位表の総失点"),
  };
  const read = {
    games: games.length,
    runsFor: sum(games.map((g) => g.runsFor)),
    runsAgainst: sum(games.map((g) => g.runsAgainst)),
  };
  if (JSON.stringify(official) !== JSON.stringify(read)) {
    throw new Error(
      `読んだ試合が順位表と合いません: 順位表 ${JSON.stringify(official)} / 読み取り ${JSON.stringify(read)}`,
    );
  }
  return games;
};

/** 投球回の表記（例: 15(2) は 15 回 2/3）をアウト数にする */
const parseOuts = (value: string | undefined): number => {
  const m = value?.match(/^(\d+)\(([012])\)$/);
  if (!m) throw new Error(`投球回を読めません: "${value ?? ""}"`);
  return Number(m[1]) * 3 + Number(m[2]);
};

export const parseTeamPlayers = (html: string, season: number): TeamPlayers => {
  const document = parseHtml(html);
  // 選べない年を指定すると、サイトが別の年を表示することがある
  const shownSeason = [...document.querySelectorAll("h2")]
    .map((h) => text(h).match(/^(\d{4})年打者成績一覧/)?.[1])
    .find((year) => year !== undefined);
  if (Number(shownSeason) !== season) {
    throw new Error(
      `${season} 年の個人成績ではありません: ${shownSeason ?? "年の表示なし"}`,
    );
  }

  // チーム合計の表は「試合」の列が無い。個人の合計と一致しないことがあるため使わない
  const rows = [...document.querySelectorAll<HTMLTableElement>("table.lgTdl10")]
    .flatMap((table) => readRows(table))
    .filter((row) => row.試合 !== undefined);

  return {
    batters: rows
      .filter((row) => row.打席数 !== undefined)
      .map((row) => {
        const n = (key: string) => toInt(row[key], `${row.名前} の${key}`);
        return {
          name: row.名前 ?? "",
          games: n("試合"),
          plateAppearances: n("打席数"),
          atBats: n("打数"),
          hits: n("安打"),
          doubles: n("二塁打"),
          triples: n("三塁打"),
          homeRuns: n("本塁打"),
          rbi: n("打点"),
          stolenBases: n("盗塁"),
          walks: n("四球"),
          hitByPitches: n("死球"),
          strikeouts: n("三振"),
        };
      }),
    pitchers: rows
      .filter((row) => row.投球回 !== undefined)
      .map((row) => {
        const n = (key: string) => toInt(row[key], `${row.名前} の${key}`);
        return {
          name: row.名前 ?? "",
          games: n("試合"),
          outs: parseOuts(row.投球回),
          strikeouts: n("奪三振"),
          walks: n("与四球"),
          hitByPitches: n("与死球"),
          hitsAllowed: n("被安打"),
          runs: n("失点"),
          earnedRuns: n("自責点"),
        };
      }),
  };
};
