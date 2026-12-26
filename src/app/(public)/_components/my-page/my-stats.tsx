"use client";

import { ChevronRight } from "lucide-react";
import Link from "next/link";
import { type ReactNode, useEffect, useState } from "react";
import { fetchMyStats } from "@/app/_actions/fetch-my-stats";
import { Button } from "@/app/_components/shadcn/button";
import { DrawerTrigger } from "@/app/_components/shadcn/drawer";
import { LoadingStatus, Skeleton } from "@/app/_components/ui/skeleton";
import type { SelectableMember } from "@/app/_features/members/api/get-members";
import type { MyStatsResult } from "@/app/_features/members/api/get-my-stats";
import { MemberRecords } from "@/app/_features/members/components/member-records";
import { RecentGames } from "@/app/(public)/_components/my-page/recent-games";
import { SeasonNumbers } from "@/app/(public)/_components/my-page/season-numbers";

type LayoutProps = {
  heading: ReactNode;
  numbers: ReactNode;
  details?: ReactNode;
};

const Layout = ({ heading, numbers, details }: LayoutProps) => (
  <section className="px-3 py-6">
    <div className="relative overflow-hidden rounded-xl bg-primary px-5 py-5 text-white">
      {heading}
      <div className="relative">{numbers}</div>
    </div>
    {details && <div className="mt-6 flex flex-col gap-y-6">{details}</div>}
  </section>
);

const Eyebrow = () => (
  <p className="font-(family-name:--font-roboto) text-xs font-bold tracking-widest text-white/60">
    MY STATS
  </p>
);

const Heading = ({ uniformNumber, name }: SelectableMember) => (
  <>
    <span
      aria-hidden
      className="absolute -right-2 -bottom-8 font-(family-name:--font-roboto) text-[9rem] leading-none font-black text-white/5"
    >
      {uniformNumber}
    </span>
    <div className="relative flex items-center gap-x-3">
      <div className="min-w-0 flex-1">
        <Eyebrow />
        <h2 className="text-xl font-bold">
          <span className="mr-2 font-(family-name:--font-roboto) text-secondary">
            {uniformNumber}
          </span>
          {name}
        </h2>
      </div>
      {/* 見た目は小さいまま、押せる範囲だけを after で 44px 以上に広げる */}
      <DrawerTrigger className="relative rounded-full border border-white/40 px-3 py-1 text-xs font-bold whitespace-nowrap transition-colors after:absolute after:-inset-x-1 after:-inset-y-2.5 hover:bg-white/10 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white">
        選び直す
      </DrawerTrigger>
    </div>
  </>
);

// 読み込みが終わったときに下の内容がなるべく動かないよう、各行の高さを出来上がりに合わせる
const NumbersSkeleton = () => (
  <LoadingStatus>
    <Skeleton className="mt-1 h-4 w-36 bg-white/15" />
    <div className="mt-4 grid grid-cols-4 justify-items-center">
      <Skeleton className="h-13 w-14 bg-white/15" />
      <Skeleton className="h-13 w-14 bg-white/15" />
      <Skeleton className="h-13 w-14 bg-white/15" />
      <Skeleton className="h-13 w-14 bg-white/15" />
    </div>
  </LoadingStatus>
);

const DetailsSkeleton = () => (
  <>
    <div>
      <Skeleton className="mb-2 h-5 w-20" />
      <ul aria-hidden className="border-t border-gray-200">
        {Array.from({ length: 5 }, (_, i) => (
          <li
            // biome-ignore lint/suspicious/noArrayIndexKey: 固定の見た目だけの並びで、順序は変わらない
            key={i}
            className="border-b border-gray-200 px-2 py-3"
          >
            <Skeleton className="h-9" />
          </li>
        ))}
      </ul>
    </div>
    <Skeleton className="h-40" />
    <Skeleton className="mx-auto h-5 w-44" />
  </>
);

/** 誰の成績を出すか分からない段階のスケルトン。読み込み中の MyStats と同じ高さにする */
export const MyStatsSkeleton = () => (
  <Layout
    heading={
      <div className="h-11">
        <Eyebrow />
        <Skeleton className="mt-1 h-5 w-32 bg-white/15" />
      </div>
    }
    numbers={<NumbersSkeleton />}
    details={<DetailsSkeleton />}
  />
);

const LoadError = ({ onRetry }: { onRetry: () => void }) => (
  <div className="mt-4 flex flex-col items-center gap-y-3">
    <p role="alert" className="text-sm">
      成績を読み込めませんでした
    </p>
    <Button
      type="button"
      variant="outline"
      size="lg"
      className="h-11 border-white/40 bg-transparent text-white hover:bg-white/10 hover:text-white"
      onClick={onRetry}
    >
      もう一度読み込む
    </Button>
  </div>
);

type State =
  | { status: "loading" }
  | { status: "loaded"; stats: MyStatsResult }
  | { status: "error" };

type Props = {
  member: SelectableMember;
};

export const MyStats = ({ member }: Props) => {
  const [state, setState] = useState<State>({ status: "loading" });
  const isLoading = state.status === "loading";

  useEffect(() => {
    if (!isLoading) return;

    let isStale = false;
    fetchMyStats(member.id).then(
      (stats) => {
        if (!isStale) setState({ status: "loaded", stats });
      },
      () => {
        if (!isStale) setState({ status: "error" });
      },
    );
    return () => {
      isStale = true;
    };
  }, [member.id, isLoading]);

  const heading = <Heading {...member} />;

  switch (state.status) {
    case "loading":
      return (
        <Layout
          heading={heading}
          numbers={<NumbersSkeleton />}
          details={<DetailsSkeleton />}
        />
      );
    case "error":
      return (
        <Layout
          heading={heading}
          numbers={
            <LoadError onRetry={() => setState({ status: "loading" })} />
          }
        />
      );
    case "loaded":
      return (
        <Layout
          heading={heading}
          numbers={<SeasonNumbers stats={state.stats} />}
          details={
            <>
              <RecentGames games={state.stats.recentGames} />
              <MemberRecords records={state.stats.records} />
              <Link
                href={`/members/${member.id}`}
                className="group mx-auto flex items-center gap-x-1 text-sm font-bold underline underline-offset-4 hover:opacity-70"
              >
                自分の成績を詳しく見る
                <ChevronRight
                  aria-hidden
                  className="size-4 transition-transform group-hover:translate-x-0.5"
                />
              </Link>
            </>
          }
        />
      );
  }
};
