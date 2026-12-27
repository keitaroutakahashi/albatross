/** チームページを取得して読む。取得した HTML は htmlDir に残し、同じ場所にあれば取得し直さない */
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { setTimeout as sleep } from "node:timers/promises";
import { fetchTsLeaguePage } from "./fetch-page";
import { TEAM_FIRST_SEASON, TEAM_SLUG } from "./own-team";
import {
  parseTeamGames,
  parseTeamName,
  parseTeamPlayers,
  type TeamGame,
  type TeamPlayers,
} from "./parse-team";

/** 相手のサイトに負荷をかけないための、ページの取得の間隔 */
const FETCH_INTERVAL_MS = 2000;

const PAGES = {
  games: { file: "lg.php", yearParam: "year" },
  players: { file: "scoreof.php", yearParam: "dateys" },
} as const;

const isBeforeFirstSeason = (slug: string, season: number) =>
  slug === TEAM_SLUG && season < TEAM_FIRST_SEASON;

export const createTeamPages = (htmlDir: string, siteUrl: string) => {
  mkdirSync(htmlDir, { recursive: true });
  let fetchedCount = 0;

  const read = async (
    slug: string,
    season: number,
    page: keyof typeof PAGES,
  ) => {
    const saved = path.join(htmlDir, `${slug}-${season}-${page}.html`);
    if (!existsSync(saved)) {
      if (fetchedCount > 0) await sleep(FETCH_INTERVAL_MS);
      fetchedCount += 1;
      const { file, yearParam } = PAGES[page];
      const url = new URL(
        `/team/${slug}/${file}?${yearParam}=${season}`,
        siteUrl,
      );
      writeFileSync(saved, await fetchTsLeaguePage(url.href));
    }
    return readFileSync(saved, "utf-8");
  };

  return {
    getFetchedCount: () => fetchedCount,

    /** date（YYYY-MM-DD）より前の試合。新しい順 */
    readGamesBefore: async (
      slug: string,
      seasons: number[],
      date: string,
    ): Promise<TeamGame[]> => {
      const games: TeamGame[] = [];
      for (const season of seasons) {
        if (isBeforeFirstSeason(slug, season)) continue;
        const html = await read(slug, season, "games");
        games.push(...parseTeamGames(html, { slug, season }));
      }
      return games
        .filter((g) => g.date < date)
        .sort((a, b) => b.date.localeCompare(a.date));
    },

    /** ページに書かれたチーム名。どの年にも参加していなければ null */
    readTeamName: async (
      slug: string,
      seasons: number[],
    ): Promise<string | null> => {
      for (const season of seasons) {
        const name = parseTeamName(await read(slug, season, "games"), slug);
        if (name) return name;
      }
      return null;
    },

    readPlayers: async (slug: string, season: number): Promise<TeamPlayers> =>
      isBeforeFirstSeason(slug, season)
        ? { batters: [], pitchers: [] }
        : parseTeamPlayers(await read(slug, season, "players"), season),
  };
};
