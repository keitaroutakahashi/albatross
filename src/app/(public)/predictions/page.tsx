import type { Metadata } from "next";
import { Root } from "@/app/(public)/predictions/_components/root";

export const metadata: Metadata = {
  title: "試合予想",
};

// 予想はスクリプトから DB に直接保存され、保存したときにページを作り直せない
export const dynamic = "force-dynamic";

export default function Page() {
  return <Root />;
}
