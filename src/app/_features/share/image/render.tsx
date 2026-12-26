import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { ImageResponse } from "next/og";
import type { ReactNode } from "react";

export const SHARE_IMAGE_SIZE = { width: 1200, height: 630 };

export const NAVY = "#0a0a33";
export const GOLD = "#e8c85a";

// 足りない文字があると next/og は Google Fonts へ取りに行き、選手名などが外部に
// 送られるため、日本語フォントを同梱して渡す。
// パスは readFile の呼び出しに直接書く。変数で渡すと、ビルドが読み込むファイルを
// 特定できず、プロジェクト全体がサーバーに含まれる
const loadFonts = async () => {
  const data = await Promise.all([
    readFile(
      join(process.cwd(), "assets/fonts/noto-sans-jp-latin-500-normal.woff"),
    ),
    readFile(
      join(process.cwd(), "assets/fonts/noto-sans-jp-latin-700-normal.woff"),
    ),
    readFile(
      join(process.cwd(), "assets/fonts/noto-sans-jp-latin-900-normal.woff"),
    ),
    readFile(
      join(process.cwd(), "assets/fonts/noto-sans-jp-japanese-500-normal.woff"),
    ),
    readFile(
      join(process.cwd(), "assets/fonts/noto-sans-jp-japanese-700-normal.woff"),
    ),
    readFile(
      join(process.cwd(), "assets/fonts/noto-sans-jp-japanese-900-normal.woff"),
    ),
  ]);
  const fonts = [
    { name: "latin", weight: 500 },
    { name: "latin", weight: 700 },
    { name: "latin", weight: 900 },
    { name: "japanese", weight: 500 },
    { name: "japanese", weight: 700 },
    { name: "japanese", weight: 900 },
  ] as const;

  return fonts.map((font, i) => ({
    ...font,
    style: "normal" as const,
    data: data[i],
  }));
};

// 画像の生成はフラグメントを展開しないため、中身はこの並びの div で包んで渡す
export const column = {
  display: "flex",
  flexDirection: "column",
  alignItems: "center",
} as const;

/** 紺地に金の枠を付けた共有画像を作る */
export const renderShareImage = async (children: ReactNode) =>
  new ImageResponse(
    <div
      style={{
        display: "flex",
        width: "100%",
        height: "100%",
        padding: 24,
        color: "white",
        background: `linear-gradient(135deg, ${NAVY} 0%, #2b2578 55%, ${NAVY} 100%)`,
      }}
    >
      {/* 一覧などで中央の正方形に切り抜かれても欠けないように、中身は中央に寄せる */}
      <div
        style={{
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "center",
          width: "100%",
          height: "100%",
          border: `4px solid ${GOLD}`,
          borderRadius: 24,
        }}
      >
        {children}
      </div>
    </div>,
    { ...SHARE_IMAGE_SIZE, fonts: await loadFonts() },
  );
