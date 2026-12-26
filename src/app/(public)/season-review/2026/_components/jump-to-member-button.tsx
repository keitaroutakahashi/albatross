"use client";

type Props = {
  memberId: number;
  name: string;
};

/**
 * 表彰の名前から、その選手のカードへ移動する。
 * ハッシュのリンクは Next のルーターが知らない履歴を作り、戻る操作が効かなくなるため、
 * URL を変えずにスクロールする
 */
export const JumpToMemberButton = ({ memberId, name }: Props) => {
  const handleClick = () => {
    const card = document.getElementById(`member-${memberId}`);
    card?.scrollIntoView({ behavior: "smooth" });
    // 移動先を枠で示す（スクロールは上で行うため、focus では動かさない）
    card?.focus({ preventScroll: true });
  };

  return (
    <button type="button" onClick={handleClick} className="cursor-pointer">
      {name}
    </button>
  );
};
