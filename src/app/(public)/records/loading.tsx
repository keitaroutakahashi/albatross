import { PageTitle } from "@/app/_components/ui/page-title";
import {
  LoadingStatus,
  Skeleton,
  SkeletonSection,
} from "@/app/_components/ui/skeleton";

/** 記録の読み込み中。タイトルはそのまま出し、チームのカードと一覧の形を示す */
export default function Loading() {
  return (
    <>
      <PageTitle title="RECORDS" subtitle="記録" />
      <LoadingStatus>
        <div className="py-6 px-3 flex flex-col gap-y-6">
          <div className="grid gap-3 md:grid-cols-3">
            <Skeleton className="h-32" />
            <Skeleton className="h-32" />
            <Skeleton className="h-32" />
          </div>
          <SkeletonSection blocks={5} />
          <SkeletonSection blocks={5} />
        </div>
      </LoadingStatus>
    </>
  );
}
