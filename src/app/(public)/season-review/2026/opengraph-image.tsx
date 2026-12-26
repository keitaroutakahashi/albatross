import { getSeasonGames } from "@/app/_features/season-review/api/get-season-review";
import {
  column,
  GOLD,
  renderShareImage,
  SHARE_IMAGE_SIZE,
} from "@/app/_features/share/image/render";
import { summarizeTeamRecord } from "@/app/_utils/stats/team-record";

export const alt = "2026年度シーズンまとめ";
export const size = SHARE_IMAGE_SIZE;
export const contentType = "image/png";

// 取り込みスクリプトは DB を直接更新するため、管理画面の更新がなくても作り直す
export const revalidate = 3600;

export default async function Image() {
  const record = summarizeTeamRecord(await getSeasonGames(2026));

  return renderShareImage(
    <div style={column}>
      <div
        style={{
          display: "flex",
          fontSize: 210,
          fontWeight: 900,
          lineHeight: 1,
          color: GOLD,
        }}
      >
        2026
      </div>
      <div
        style={{
          display: "flex",
          fontSize: 52,
          fontWeight: 900,
          letterSpacing: 8,
        }}
      >
        SEASON REVIEW
      </div>
      {record.games > 0 && (
        <div
          style={{
            display: "flex",
            marginTop: 44,
            fontSize: 72,
            fontWeight: 700,
          }}
        >
          {`${record.wins}勝 ${record.losses}敗 ${record.draws}分`}
        </div>
      )}
    </div>,
  );
}
