import { SectionGroup } from "@/app/_components/ui/section-group";
import { SubSectionGroup } from "@/app/_components/ui/sub-section-group";
import type { KeyPlayers as KeyPlayersData } from "@/app/_features/predictions/schemas/prediction";

const roleLabels = { batter: "打者", pitcher: "投手" } as const;

const PlayerList = ({ players }: { players: KeyPlayersData["team"] }) => (
  <ul className="flex flex-col gap-y-3">
    {players.map(({ name, role, stats, comment }) => (
      <li key={`${name}-${role}`} className="rounded-lg bg-gray-50 p-4">
        <p className="flex items-center gap-x-2">
          <span className="rounded bg-primary px-1.5 py-0.5 text-xs text-white">
            {roleLabels[role]}
          </span>
          <span className="font-bold">{name}</span>
        </p>
        <p className="mt-2 text-sm font-bold text-secondary">{stats}</p>
        <p className="mt-1 text-sm text-gray-700">{comment}</p>
      </li>
    ))}
  </ul>
);

type Props = {
  keyPlayers: KeyPlayersData;
};

export const KeyPlayers = ({ keyPlayers }: Props) => {
  return (
    <SectionGroup title="キーマン">
      <SubSectionGroup title="警戒する選手">
        <PlayerList players={keyPlayers.opponent} />
      </SubSectionGroup>
      <SubSectionGroup title="Albatross のキーマン">
        <PlayerList players={keyPlayers.team} />
      </SubSectionGroup>
    </SectionGroup>
  );
};
