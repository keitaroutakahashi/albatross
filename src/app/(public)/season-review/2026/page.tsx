import type { Metadata } from "next";
import { Root } from "@/app/(public)/season-review/2026/_components/root";

export const metadata: Metadata = {
  title: "2026年度シーズンまとめ",
  description: "2026年度のチーム戦績、表彰、メンバーの振り返り",
};

// 取り込みスクリプトは DB を直接更新するため、管理画面の更新がなくても作り直す
export const revalidate = 3600;

export default function Page() {
  return <Root />;
}
