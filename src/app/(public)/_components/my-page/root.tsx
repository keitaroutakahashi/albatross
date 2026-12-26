import { getSelectableMembers } from "@/app/_features/members/api/get-members";
import { MyPage } from "@/app/(public)/_components/my-page/my-page";

export const Root = async () => (
  <MyPage members={await getSelectableMembers()} />
);
