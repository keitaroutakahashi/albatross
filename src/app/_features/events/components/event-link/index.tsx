import Link from "next/link";
import type { ComponentProps } from "react";

type Props = Omit<ComponentProps<typeof Link>, "href" | "prefetch"> & {
  eventId: number;
};

/**
 * 試合・練習の詳細へのリンク。
 * 先読みすると詳細の generateMetadata が DB を読み、リンクの数だけリクエストが増えるため、先読みしない
 */
export const EventLink = ({ eventId, ...props }: Props) => (
  <Link {...props} href={`/events/${eventId}`} prefetch={false} />
);
