import { codeInspectorPlugin } from "code-inspector-plugin";
import type { NextConfig } from "next";

// code-inspector は最初に変換したファイルにブラウザ向けの部品を差し込む。
// 共有画像のファイルに差し込まれると画像の生成に失敗するため、対象から外す
const codeInspectorRules = Object.fromEntries(
  Object.entries(codeInspectorPlugin({ bundler: "turbopack" })).map(
    ([glob, rule]) => [
      glob,
      {
        ...(rule as object),
        condition: {
          not: { path: /opengraph-image\.tsx$|_features\/share\/image\// },
        },
      },
    ],
  ),
);

const nextConfig: NextConfig = {
  typedRoutes: true,
  turbopack: {
    rules: codeInspectorRules,
  },
};

export default nextConfig;
