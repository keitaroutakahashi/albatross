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

// script-src は指定しない。静的に生成するページでは nonce を使えず、
// Next.js とトップのインラインスクリプトが動かなくなるため
const contentSecurityPolicy = [
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'none'",
  "object-src 'none'",
].join("; ");

const nextConfig: NextConfig = {
  typedRoutes: true,
  headers: () => [
    {
      source: "/:path*",
      headers: [
        { key: "Content-Security-Policy", value: contentSecurityPolicy },
        { key: "X-Content-Type-Options", value: "nosniff" },
        { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
        {
          key: "Permissions-Policy",
          value: "camera=(), geolocation=(), microphone=()",
        },
      ],
    },
  ],
  turbopack: {
    rules: codeInspectorRules,
  },
};

export default nextConfig;
