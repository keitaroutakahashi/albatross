"use client";

import { useState } from "react";
import { Drawer } from "@/app/_components/shadcn/drawer";
import type { SelectableMember } from "@/app/_features/members/api/get-members";
import { BeforeHydration } from "@/app/(public)/_components/my-page/before-hydration";
import { EntryBar } from "@/app/(public)/_components/my-page/entry-bar";
import { MemberPicker } from "@/app/(public)/_components/my-page/member-picker";
import { MyStats } from "@/app/(public)/_components/my-page/my-stats";
import {
  saveMyMemberId,
  useMyMemberId,
} from "@/app/(public)/_components/my-page/use-my-member-id";

type Props = {
  members: SelectableMember[];
};

/** 端末に保存した選手の成績。まだ選んでいなければ、選ぶための入口を出す */
export const MyPage = ({ members }: Props) => {
  const myMemberId = useMyMemberId();
  const [isPickerOpen, setIsPickerOpen] = useState(false);
  // 退団などで一覧から外れた ID は、選んでいない扱いにする
  const member = members.find(({ id }) => id === myMemberId);

  const handleSelect = (memberId: number | null) => {
    saveMyMemberId(memberId);
    setIsPickerOpen(false);
  };

  return (
    // 帯の中に置くと、選んだ瞬間に帯ごと外れて閉じる処理が途中で切れるため、Drawer はここに 1 つだけ置く。
    // autoFocus が無いと、開いてもフォーカスが Drawer の外に残る
    <Drawer open={isPickerOpen} onOpenChange={setIsPickerOpen} autoFocus>
      {myMemberId === undefined ? (
        <BeforeHydration members={members} />
      ) : member ? (
        <MyStats key={member.id} member={member} />
      ) : (
        <EntryBar />
      )}
      <MemberPicker
        members={members}
        selectedId={member?.id}
        onSelect={handleSelect}
      />
    </Drawer>
  );
};
