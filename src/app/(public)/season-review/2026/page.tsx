import type { Metadata } from "next";
import { Root } from "@/app/(public)/season-review/2026/_components/root";

export const metadata: Metadata = {
  title: "2026年度シーズンまとめ",
  description: "2026年度のチーム戦績、表彰、メンバーの振り返り",
};

// 取り込みスクリプトからの反映に失敗しても、1 時間後には新しくなるようにする
export const revalidate = 3600;

export default function Page() {
  return <Root />;
}
