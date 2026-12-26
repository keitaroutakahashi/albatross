import type { SelectableMember } from "@/app/_features/members/api/get-members";
import { EntryBar } from "@/app/(public)/_components/my-page/entry-bar";
import { MyStatsSkeleton } from "@/app/(public)/_components/my-page/my-stats";
import { MY_MEMBER_ID_KEY } from "@/app/(public)/_components/my-page/use-my-member-id";

/** 一覧に無い ID が残っていると、スケルトンのあとで帯に縮むため、選べる選手のときだけ印を付ける */
const markSavedMember = (members: SelectableMember[]) =>
  `try{if(${JSON.stringify(members.map(({ id }) => String(id)))}.includes(localStorage.getItem("${MY_MEMBER_ID_KEY}")))document.documentElement.setAttribute("data-my-member","")}catch(e){}`;

type Props = {
  members: SelectableMember[];
};

/**
 * 保存した値が分かる前（静的な HTML と、ハイドレーション中）の表示。
 * 起動してから帯を成績に置き換えると下の内容が押し下げられるため、
 * 両方を HTML に入れ、最初の描画より前に動くスクリプトの印を見て CSS で出し分ける
 */
export const BeforeHydration = ({ members }: Props) => (
  <>
    <script
      // biome-ignore lint/security/noDangerouslySetInnerHtml: 固定の文字列と数値の ID だけで、入力を含まない
      dangerouslySetInnerHTML={{ __html: markSavedMember(members) }}
    />
    <div className="in-data-my-member:hidden">
      <EntryBar />
    </div>
    <div className="hidden in-data-my-member:block">
      <MyStatsSkeleton />
    </div>
  </>
);
