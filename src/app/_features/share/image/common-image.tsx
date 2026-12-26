import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { column, renderShareImage } from "@/app/_features/share/image/render";

/** トップや成績など、ページ固有の画像がないところで使う共有画像 */
export const renderCommonImage = async () => {
  const logo = await readFile(join(process.cwd(), "public/images/logo.png"));

  return renderShareImage(
    <div style={column}>
      {/* biome-ignore lint/performance/noImgElement: ImageResponse では img を使う */}
      <img
        alt=""
        src={`data:image/png;base64,${logo.toString("base64")}`}
        width={560}
        height={198}
      />
      <div
        style={{
          display: "flex",
          marginTop: 40,
          fontSize: 44,
          fontWeight: 900,
          letterSpacing: 4,
        }}
      >
        WE ARE ALBATROSS
      </div>
    </div>,
  );
};
