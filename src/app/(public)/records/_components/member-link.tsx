import Link from "next/link";
import type { ReactNode } from "react";

type Props = {
  memberId: number;
  className?: string;
  children: ReactNode;
};

/**
 * 選手ページへのリンク。
 * 選手ページは先読みでも DB を読み、並べた選手の数だけリクエストが増えるため、先読みしない
 */
export const MemberLink = ({ memberId, ...props }: Props) => (
  <Link {...props} href={`/members/${memberId}`} prefetch={false} />
);
