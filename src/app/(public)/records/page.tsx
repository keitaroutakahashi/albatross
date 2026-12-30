import type { Metadata } from "next";
import { Root } from "@/app/(public)/records/_components/root";

export const metadata: Metadata = {
  title: "記録",
};

// 次の公式戦は日時が過ぎると切り替わるため、データの更新がなくても作り直す
export const revalidate = 3600;

export default function Page() {
  return <Root />;
}
