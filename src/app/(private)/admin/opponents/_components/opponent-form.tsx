"use client";

import { TextField } from "@/app/(private)/admin/_components/form-fields";
import { FormShell } from "@/app/(private)/admin/_components/form-shell";
import type { ActionState } from "@/app/(private)/admin/_utils/action-state";
import type { OpponentModel } from "@/generated/prisma/models/Opponent";

type Props = {
  action: (prev: ActionState, formData: FormData) => Promise<ActionState>;
  initial?: OpponentModel;
  deleteTarget?: { name: string; action: () => Promise<ActionState> };
};

export const OpponentForm = ({ action, initial, deleteTarget }: Props) => {
  return (
    <FormShell action={action} deleteTarget={deleteTarget}>
      {(state) => (
        <>
          <TextField
            name="name"
            label="チーム名"
            state={state}
            required
            maxLength={50}
            defaultValue={initial?.name}
          />
          <TextField
            name="tsLeagueUrl"
            label="ts-league のチームページ"
            state={state}
            type="url"
            placeholder="https://"
            hint="試合予想で、相手の成績を取得するのに使います"
            defaultValue={initial?.tsLeagueUrl ?? undefined}
          />
        </>
      )}
    </FormShell>
  );
};
