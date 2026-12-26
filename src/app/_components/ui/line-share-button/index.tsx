"use client";

import { Share2 } from "lucide-react";
import { Button } from "@/app/_components/shadcn/button";

type Props = {
  /** 共有するページのパス（例: /season-review/2026#member-1） */
  path: string;
  label: string;
};

export const ShareButton = ({ path, label }: Props) => {
  // 共有する URL は、表示中のサイトのオリジンから組み立てる
  const handleClick = () => {
    const url = encodeURIComponent(`${window.location.origin}${path}`);
    window.open(
      `https://social-plugins.line.me/lineit/share?url=${url}`,
      "_blank",
      "noopener,noreferrer",
    );
  };

  return (
    <Button type="button" variant="outline" size="sm" onClick={handleClick}>
      <Share2 aria-hidden />
      {label}
    </Button>
  );
};
