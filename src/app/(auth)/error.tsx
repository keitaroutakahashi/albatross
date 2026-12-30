"use client";

import { ErrorScreen } from "@/app/_components/ui/error-screen";

/**
 * 公開ページへのリンクがある app/error.tsx は使わない。
 * 公開ページで読み込んだ Google アナリティクスは、ブラウザで戻った後も動き続け、
 * 招待リンクの URL に入っているトークンを Google に送ってしまうため
 */
export default function ErrorPage() {
  return <ErrorScreen title="エラーが発生しました 🥲" hasHomeLink={false} />;
}
