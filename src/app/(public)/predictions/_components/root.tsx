import { PageTitle } from "@/app/_components/ui/page-title";
import { getPredictions } from "@/app/_features/predictions/api/get-predictions";
import { PredictionItem } from "@/app/(public)/predictions/_components/prediction-item";

export const Root = async () => {
  const predictions = await getPredictions();

  return (
    <div>
      <PageTitle title="PREDICTIONS" subtitle="試合予想" />
      <main className="px-3 py-6">
        {predictions.length === 0 ? (
          <p className="text-sm text-gray-500">まだ予想がありません</p>
        ) : (
          <ul className="flex flex-col gap-y-3">
            {predictions.map((prediction) => (
              <li key={prediction.id}>
                <PredictionItem prediction={prediction} />
              </li>
            ))}
          </ul>
        )}
      </main>
    </div>
  );
};
