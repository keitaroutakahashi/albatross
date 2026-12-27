"use client";

import { Check, Copy, Link as LinkIcon } from "lucide-react";
import { useState, useTransition } from "react";
import { Button } from "@/app/_components/shadcn/button";
import { Input } from "@/app/_components/shadcn/input";
import { Spinner } from "@/app/_components/ui/spinner";

type IssueResult =
  { ok: true; url: string; expiresAt: string } | { ok: false; message: string };

type Props = {
  /** 一般ユーザーはログインできないため、招待を発行しない */
  canSignIn: boolean;
  passkeyCount: number;
  /** ログイン中のユーザー自身の画面か */
  isSelf?: boolean;
  issue: () => Promise<IssueResult>;
};

const dateTimeFormat = new Intl.DateTimeFormat("ja-JP", {
  dateStyle: "medium",
  timeStyle: "short",
  timeZone: "Asia/Tokyo",
});

/** パスキー登録用の招待リンクの発行。リンクは発行直後にしか表示できない（DB にはハッシュしか残らない） */
export const InvitationPanel = ({
  canSignIn,
  passkeyCount,
  isSelf = false,
  issue,
}: Props) => {
  const [result, setResult] = useState<IssueResult>();
  const [copied, setCopied] = useState(false);
  const [isPending, startTransition] = useTransition();

  if (!canSignIn) {
    return (
      <p className="mx-4 mt-4 rounded-md bg-muted px-3 py-2 text-sm text-muted-foreground">
        一般ユーザーは、ログインできません。
      </p>
    );
  }

  // passkeyCount は画面を開いたときの値のまま変わらないため、発行したあとは使わない。
  // 本人がリンクから登録を済ませたかどうかも、この画面では分からない
  const issued = result?.ok === true;
  const reissue = passkeyCount > 0 || issued;

  const registeredStatus =
    passkeyCount > 0 ? `登録済み（${passkeyCount} 件）` : "未登録";
  const passkeyStatus = issued ? "登録待ち" : registeredStatus;

  const handleIssue = () => {
    // 再発行はパスキーと既存のログインを失効させるため、確認を挟む
    if (
      reissue &&
      !window.confirm(
        [
          `招待リンクを再発行すると、${isSelf ? "あなた自身" : "このユーザー"}の以前のリンク・登録済みのパスキー・現在のログインはすべて無効になり、新しいリンクから登録し直すまでログインできません。`,
          // 自分のログインも消えるため、画面を閉じるとリンクを見直せず、管理画面に入れなくなる
          isSelf &&
            "リンクは一度しか表示されないため、登録し直すまで、この画面を閉じないでください。",
          "再発行しますか？",
        ]
          .filter(Boolean)
          .join(""),
      )
    ) {
      return;
    }
    startTransition(async () => {
      setCopied(false);
      setResult(await issue());
    });
  };

  const handleCopy = async (url: string) => {
    await navigator.clipboard.writeText(url);
    setCopied(true);
  };

  return (
    <section className="mx-4 mt-4 flex flex-col gap-3 rounded-md border p-3">
      <div className="flex items-center justify-between gap-3">
        <div className="min-w-0">
          <p className="text-sm font-bold">パスキー</p>
          <p className="text-xs text-muted-foreground">{passkeyStatus}</p>
        </div>
        <Button
          type="button"
          variant="outline"
          size="sm"
          // 自分に発行するとログインが消える。もう一度押すとログイン画面へ移り、リンクを見直せなくなる
          disabled={isPending || (isSelf && issued)}
          onClick={handleIssue}
        >
          {isPending ? <Spinner /> : <LinkIcon />}
          {reissue ? "招待リンクを再発行" : "招待リンクを発行"}
        </Button>
      </div>

      {result && !result.ok && (
        <p role="alert" className="text-sm text-destructive">
          {result.message}
        </p>
      )}

      {result?.ok && (
        <div className="flex flex-col gap-2">
          <div className="flex gap-2">
            <Input
              readOnly
              value={result.url}
              aria-label="招待リンク"
              onFocus={(e) => e.currentTarget.select()}
            />
            <Button
              type="button"
              variant="outline"
              size="icon"
              aria-label="コピー"
              onClick={() => handleCopy(result.url)}
            >
              {copied ? <Check /> : <Copy />}
            </Button>
          </div>
          <p className="text-xs text-muted-foreground">
            {dateTimeFormat.format(new Date(result.expiresAt))}{" "}
            まで有効です。このリンクは今だけ表示されます。本人にだけ送ってください。
          </p>
        </div>
      )}
    </section>
  );
};
