import type { GameShareImage } from "@/app/_features/share/event-share";
import {
  column,
  GOLD,
  NAVY,
  renderShareImage,
} from "@/app/_features/share/image/render";
import type { GameResult } from "@/generated/prisma/enums";

const resultLabels: Record<GameResult, { text: string; background: string }> = {
  win: { text: "WIN", background: GOLD },
  lose: { text: "LOSE", background: "#c9ccd8" },
  draw: { text: "DRAW", background: "#ffffff" },
};

const line = (size: number, weight: 500 | 700 | 900, marginTop = 0) => ({
  display: "flex",
  fontSize: size,
  fontWeight: weight,
  marginTop,
});

const pill = (background: string, color: string) => ({
  display: "flex",
  marginTop: 12,
  padding: "0 40px",
  borderRadius: 999,
  background,
  color,
  fontSize: 38,
  fontWeight: 900,
});

// 長いチーム名は、中央の正方形に近い幅に収まるように小さくする
const opponentSize = (name: string) => (name.length > 11 ? 38 : 50);

export const renderGameImage = (image: GameShareImage) => {
  if (image.status === "completed") {
    const result = image.result && resultLabels[image.result];

    return renderShareImage(
      <div style={column}>
        <div style={line(32, 500)}>{image.headline}</div>
        {result && (
          <div style={pill(result.background, NAVY)}>{result.text}</div>
        )}
        {image.score ? (
          <div style={{ ...line(190, 900), lineHeight: 1.15 }}>
            {image.score}
          </div>
        ) : (
          <div style={line(100, 900, 40)}>試合終了</div>
        )}
        <div style={line(opponentSize(image.opponent), 700)}>
          {`vs ${image.opponent}`}
        </div>
        {image.ground && <div style={line(30, 500)}>{image.ground}</div>}
        {image.mvp && (
          <div style={{ ...line(36, 700, 14), color: GOLD }}>
            {`MVP　${image.mvp}`}
          </div>
        )}
      </div>,
    );
  }

  const canceled = image.status === "canceled";

  return renderShareImage(
    <div style={column}>
      {canceled ? (
        <div style={pill("#e5484d", "#ffffff")}>中止</div>
      ) : (
        <div style={{ ...line(40, 900), color: GOLD, letterSpacing: 10 }}>
          GAME SCHEDULE
        </div>
      )}
      <div style={line(110, 900, 8)}>{image.date}</div>
      <div style={line(64, 700)}>{`${image.time} 開始`}</div>
      <div style={line(opponentSize(image.opponent), 700, 20)}>
        {`vs ${image.opponent}`}
      </div>
      {image.ground && <div style={line(36, 500)}>{image.ground}</div>}
      {image.cancelReason && (
        <div style={{ ...line(32, 500, 6), color: GOLD }}>
          {image.cancelReason}
        </div>
      )}
    </div>,
  );
};
