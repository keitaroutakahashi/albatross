import type { Metadata } from "next";
import { Root } from "@/app/(public)/records/_components/root";

export const metadata: Metadata = {
  title: "記録",
};

// 試合はスクリプトからも DB に直接取り込まれ、そのときはページを作り直せないため、1 時間ごとに作り直す
export const revalidate = 3600;

export default function Page() {
  return <Root />;
}
