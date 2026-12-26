import { Suspense } from "react";
import { BattingStats } from "@/app/(public)/_components/batting-stats";
import { Hero } from "@/app/(public)/_components/hero";
import { LatestGame } from "@/app/(public)/_components/latest-game";
import { Root as MyPageRoot } from "@/app/(public)/_components/my-page/root";
import { NextGameBar } from "@/app/(public)/_components/next-game-bar";
import { PitchingStats } from "@/app/(public)/_components/pitching-stats";
import { Schedule } from "@/app/(public)/_components/schedule";
import { SeasonBanner } from "@/app/(public)/_components/season-banner";

// 直近の試合・次の試合・今シーズンは日付で切り替わるため、管理画面の更新がなくても作り直す
export const revalidate = 3600;

export default function Page() {
  return (
    <div className="">
      {/* 最初の画面に直近の結果や次の試合が入るよう、写真の高さを抑える。
          dvh だとスマホのスクロールでアドレスバーが出入りするたびに高さが変わり、
          object-cover の画像が拡大・縮小して見えるため、高さが変わらない svh を使う */}
      <div className="flex flex-col">
        <div className="flex flex-col h-[40svh] min-h-64 md:h-[55svh]">
          <Hero />
        </div>
        <NextGameBar />
      </div>
      {/* Suspense で囲むと中身が後から差し込まれ、下の内容がずれることがあるため囲まない */}
      <MyPageRoot />
      <Suspense fallback={null}>
        <SeasonBanner />
      </Suspense>
      {/* 試合データの取得を待たずに以降を先に描画する。
          終了した試合が無ければ LatestGame は何も描画しないため fallback も置かない */}
      <Suspense fallback={null}>
        <LatestGame />
      </Suspense>
      <Suspense fallback={null}>
        <Schedule />
      </Suspense>
      <Suspense fallback={null}>
        <BattingStats />
      </Suspense>
      <Suspense fallback={null}>
        <PitchingStats />
      </Suspense>
    </div>
  );
}
