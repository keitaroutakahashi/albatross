"use client";

import { Share2 } from "lucide-react";
import { Button } from "@/app/_components/shadcn/button";

type Props = {
  /** 共有するページのパス（例: /season-review/2026#member-1） */
  path: string;
  label: string;
  /** URL と一緒に送る文章 */
  text?: string;
  className?: string;
};

export const ShareButton = ({ path, label, text, className }: Props) => {
  // 共有する URL は、表示中のサイトのオリジンから組み立てる
  const handleClick = () => {
    const url = encodeURIComponent(`${window.location.origin}${path}`);
    const textParam = text ? `&text=${encodeURIComponent(text)}` : "";
    window.open(
      `https://social-plugins.line.me/lineit/share?url=${url}${textParam}`,
      "_blank",
      "noopener,noreferrer",
    );
  };

  return (
    <Button
      type="button"
      variant="outline"
      size="sm"
      onClick={handleClick}
      className={className}
    >
      <Share2 aria-hidden />
      {label}
    </Button>
  );
};
