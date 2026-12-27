import { PageTitle } from "@/app/_components/ui/page-title";
import { getRecords } from "@/app/_features/records/api/get-records";
import { Achievements } from "@/app/(public)/records/_components/achievements";
import { NearMilestones } from "@/app/(public)/records/_components/near-milestones";
import { TeamRecords } from "@/app/(public)/records/_components/team-records";

export const Root = async () => {
  const { team, near, achievements } = await getRecords();

  return (
    <>
      <PageTitle title="RECORDS" subtitle="記録" />
      <main className="py-6 px-3 flex flex-col gap-y-6">
        <p className="text-xs text-gray-500">
          公式戦（全年度）の通算。チームの記録は助っ人を含み、個人の記録は含みません
        </p>
        <TeamRecords milestones={team} />
        <NearMilestones milestones={near} />
        <Achievements achievements={achievements} />
      </main>
    </>
  );
};
