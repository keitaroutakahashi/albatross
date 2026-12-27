import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from "@/app/_components/shadcn/tabs";
import { PageTitle } from "@/app/_components/ui/page-title";
import { getRecords } from "@/app/_features/records/api/get-records";
import { CloseGrandRecords } from "@/app/(public)/records/_components/close-grand-records";
import { GrandRecords } from "@/app/(public)/records/_components/grand-records";
import { NearMilestones } from "@/app/(public)/records/_components/near-milestones";
import { TeamRecords } from "@/app/(public)/records/_components/team-records";

export const Root = async () => {
  const { team, nextGame, reach, soon, grand } = await getRecords();

  const tabs = [
    {
      value: "near",
      title: "もうすぐ達成",
      content: (
        <NearMilestones
          nextGame={nextGame}
          reach={reach}
          soon={soon}
          closeGrand={grand.close}
        />
      ),
    },
    {
      value: "grand",
      title: "大記録",
      content: <GrandRecords grand={grand} />,
    },
  ];

  return (
    <>
      <PageTitle title="RECORDS" subtitle="記録" />
      <main className="py-6 px-3 flex flex-col gap-y-6">
        <TeamRecords milestones={team} />
        {grand.close.length > 0 && (
          <CloseGrandRecords closeGrand={grand.close} />
        )}

        <Tabs defaultValue="near" className="gap-y-4">
          <TabsList>
            {tabs.map(({ value, title }) => (
              <TabsTrigger key={value} value={value} className="min-h-11">
                {title}
              </TabsTrigger>
            ))}
          </TabsList>
          {tabs.map(({ value, title, content }) => (
            <TabsContent key={value} value={value}>
              <h2 className="sr-only">{title}</h2>
              {content}
            </TabsContent>
          ))}
        </Tabs>

        <p className="text-xs text-gray-500">
          公式戦（全年度）の通算。チームの記録は助っ人を含み、個人の記録は含みません
        </p>
      </main>
    </>
  );
};
