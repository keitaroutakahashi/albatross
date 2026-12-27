import { ChevronRight, Swords } from "lucide-react";
import Link from "next/link";
import { getGamePredictionId } from "@/app/_features/predictions/api/get-predictions";
import { cn } from "@/lib/utils";

type Props = {
  game: { id: number; opponentId: number | null };
  className?: string;
};

export const PredictionLink = async ({ game, className }: Props) => {
  const predictionId = await getGamePredictionId(game);

  if (predictionId === null) {
    return null;
  }

  return (
    <Link
      href={`/predictions/${predictionId}`}
      className={cn(
        "group flex items-center justify-center gap-x-2 rounded-full bg-secondary px-5 py-2.5 text-sm font-bold text-secondary-foreground transition-opacity hover:opacity-80",
        className,
      )}
    >
      <Swords aria-hidden className="size-4" />
      試合予想と攻略ポイントを見る
      <ChevronRight
        aria-hidden
        className="size-4 transition-transform group-hover:translate-x-0.5"
      />
    </Link>
  );
};
