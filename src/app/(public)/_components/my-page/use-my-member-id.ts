"use client";

import { useSyncExternalStore } from "react";

export const MY_MEMBER_ID_KEY = "albatross:my-member-id";

/** 使えない環境では、localStorage に触れるだけで例外になる。そのときは選んでいない扱いにする */
const readMyMemberId = (): number | null => {
  try {
    const value = localStorage.getItem(MY_MEMBER_ID_KEY);

    return value !== null && /^\d+$/.test(value) ? Number(value) : null;
  } catch {
    return null;
  }
};

const subscribe = (onChange: () => void) => {
  window.addEventListener("storage", onChange);
  return () => window.removeEventListener("storage", onChange);
};

/** 選んだメンバーを端末に保存する。null で解除する */
export const saveMyMemberId = (memberId: number | null) => {
  try {
    if (memberId === null) {
      localStorage.removeItem(MY_MEMBER_ID_KEY);
    } else {
      localStorage.setItem(MY_MEMBER_ID_KEY, String(memberId));
    }
  } catch {
    // 保存できない環境でも、トップの表示は続ける
  }
  // ブラウザは書き込んだタブ自身には storage イベントを送らない
  window.dispatchEvent(new StorageEvent("storage", { key: MY_MEMBER_ID_KEY }));
};

/**
 * 端末に保存したメンバーの ID。選んでいなければ null。
 * サーバー描画とハイドレーション中は、まだ分からないため undefined
 */
export const useMyMemberId = () =>
  useSyncExternalStore<number | null | undefined>(
    subscribe,
    readMyMemberId,
    () => undefined,
  );
