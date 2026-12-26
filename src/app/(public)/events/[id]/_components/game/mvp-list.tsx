import type { GameDetail } from "@/app/_features/games/api/get-games";

type Props = {
  mvps: GameDetail["mvps"];
};

export const MvpList = ({ mvps }: Props) => (
  <ul className="border-t">
    {mvps.map((mvp) => (
      <li key={mvp.id} className="border-b p-3">
        <p className="text-sm font-semibold">{mvp.participant.member.name}</p>
        {mvp.comment && (
          <p className="mt-1 whitespace-pre-wrap text-sm text-gray-700">
            {mvp.comment}
          </p>
        )}
      </li>
    ))}
  </ul>
);
