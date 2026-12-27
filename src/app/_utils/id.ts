import { notFound } from "next/navigation";

/** DB の ID（Int）の上限 */
export const MAX_ID = 2_147_483_647;

/** DB の ID として使える値か。範囲外の数値を DB に渡すと、エラーになる */
export const isId = (value: unknown): value is number =>
  Number.isInteger(value) && Number(value) > 0 && Number(value) <= MAX_ID;

/** URL の動的セグメントを ID に変換する。不正な値は 404 にする */
export const parseId = (value: string): number => {
  const id = Number(value);
  if (!isId(id)) notFound();
  return id;
};
