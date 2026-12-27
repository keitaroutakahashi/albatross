import { PageTitle } from "@/app/_components/ui/page-title";
import { LoadingStatus, Skeleton } from "@/app/_components/ui/skeleton";

/** 記録の読み込み中。タイトルはそのまま出し、チームのカード、タブ、最初のタブのカードの形を示す */
export default function Loading() {
  return (
    <>
      <PageTitle title="RECORDS" subtitle="記録" />
      <LoadingStatus>
        <div className="py-6 px-3 flex flex-col gap-y-6">
          <div className="space-y-2">
            <Skeleton className="h-8 w-32" />
            <div className="grid grid-cols-3 gap-2 md:gap-3">
              <Skeleton className="h-28" />
              <Skeleton className="h-28" />
              <Skeleton className="h-28" />
            </div>
          </div>
          <Skeleton className="h-11" />
          <div className="grid grid-cols-2 gap-2 md:grid-cols-3 md:gap-3">
            <Skeleton className="h-20" />
            <Skeleton className="h-20" />
            <Skeleton className="h-20" />
            <Skeleton className="h-20" />
            <Skeleton className="h-20" />
            <Skeleton className="h-20" />
          </div>
        </div>
      </LoadingStatus>
    </>
  );
}
