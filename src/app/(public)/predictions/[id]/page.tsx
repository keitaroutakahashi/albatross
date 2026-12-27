import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { cache } from "react";
import { getPrediction } from "@/app/_features/predictions/api/get-predictions";
import { toPredictionShare } from "@/app/_features/predictions/utils/prediction-share";
import { parseId } from "@/app/_utils/id";
import { Root } from "@/app/(public)/predictions/[id]/_components/root";

type Props = {
  params: Promise<{ id: string }>;
};

// generateMetadata とページで同じデータを使うため、リクエスト内で使い回す
const getCachedPrediction = cache(getPrediction);

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const prediction = await getCachedPrediction(parseId((await params).id));

  return prediction ? toPredictionShare(prediction) : {};
}

export default async function Page({ params }: Props) {
  const prediction = await getCachedPrediction(parseId((await params).id));

  if (!prediction) {
    notFound();
  }

  return <Root prediction={prediction} />;
}
