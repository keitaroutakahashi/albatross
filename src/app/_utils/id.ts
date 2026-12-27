import { notFound } from "next/navigation";

/** DB の ID（Int）の上限 */
export const MAX_ID = 2_147_483_647;

/** URL の動的セグメントを ID に変換する。不正な値は 404 にする */
export const parseId = (value: string): number => {
  const id = Number(value);
  if (!Number.isInteger(id) || id <= 0 || id > MAX_ID) notFound();
  return id;
};
