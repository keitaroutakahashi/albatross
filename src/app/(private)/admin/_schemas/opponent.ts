import { z } from "zod";
import {
  httpUrl,
  optionalText,
  requiredText,
} from "@/app/(private)/admin/_schemas/fields";

/** ts-league のチームページ。試合予想がこの URL の名前（/team/<名前>/）から成績のページを決める */
const tsLeagueUrl = optionalText(200).pipe(
  httpUrl
    .refine(
      // URL として読めない値でも、httpUrl の検証に続けてここまで呼ばれる
      (v) => /^\/team\/[^/]+\/$/.test(URL.parse(v)?.pathname ?? ""),
      "チームページの URL（…/team/チーム名/）を入力してください",
    )
    .nullable(),
);

export const opponentSchema = z.object({
  name: requiredText(50),
  tsLeagueUrl,
});
