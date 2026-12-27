import {
  LoadingStatus,
  Skeleton,
  SkeletonSection,
} from "@/app/_components/ui/skeleton";

/** 予想の読み込み中。対戦カードと各セクションの形に合わせる */
export default function Loading() {
  return (
    <LoadingStatus>
      <Skeleton className="h-64 w-full rounded-none" />
      <div className="flex flex-col gap-y-10 px-3 py-6">
        <SkeletonSection />
        <SkeletonSection />
        <SkeletonSection blocks={2} />
      </div>
    </LoadingStatus>
  );
}
