import { SectionGroup } from "@/app/_components/ui/section-group";
import type { PredictionDetail } from "@/app/_features/predictions/api/get-predictions";

type Props = {
  keyPoints: PredictionDetail["keyPoints"];
};

export const KeyPoints = ({ keyPoints }: Props) => {
  return (
    <SectionGroup title="攻略ポイント">
      <ol className="flex flex-col gap-y-3">
        {keyPoints.map(({ title, body }, i) => (
          <li
            key={title}
            className="flex gap-x-3 rounded-lg border border-gray-200 p-4"
          >
            <span
              aria-hidden
              className="font-(family-name:--font-roboto) text-3xl leading-none font-bold text-secondary"
            >
              {i + 1}
            </span>
            <div>
              <h3 className="font-bold">{title}</h3>
              <p className="mt-1 text-sm text-gray-700">{body}</p>
            </div>
          </li>
        ))}
      </ol>
    </SectionGroup>
  );
};
