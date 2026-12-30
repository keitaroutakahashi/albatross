import type { Metadata } from "next";
import { Root } from "@/app/(public)/privacy/_components/root";

export const metadata: Metadata = {
  title: "プライバシーポリシー",
};

export default function Page() {
  return <Root />;
}
