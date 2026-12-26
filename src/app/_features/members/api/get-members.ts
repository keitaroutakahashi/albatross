import { notFound } from "next/navigation";
import { statsMemberWhere } from "@/app/_features/members/api/member-filter";
import { sortMembersForSelect } from "@/app/_features/members/utils/member-order";
import prisma from "@/lib/prisma";

// 助っ人は選手一覧・選手詳細ページの対象外
export const getMembers = async () => {
  const members = await prisma.member.findMany({
    where: { category: "regular" },
  });

  return members;
};

export const getMember = async (id: number) => {
  const member = await prisma.member.findFirst({
    where: { id, category: "regular" },
  });

  if (!member) notFound();

  return member;
};

export type SelectableMember = {
  id: number;
  name: string;
  uniformNumber: string | null;
};

/** トップの「自分の成績」で選べる選手。在籍中の正規メンバーを背番号順に返す */
export const getSelectableMembers = async (): Promise<SelectableMember[]> => {
  const members = await prisma.member.findMany({
    where: { ...statsMemberWhere, isActive: true },
    select: { id: true, name: true, uniformNumber: true, isActive: true },
  });

  return sortMembersForSelect(members).map(({ id, name, uniformNumber }) => ({
    id,
    name,
    uniformNumber,
  }));
};
