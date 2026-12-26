import { Check } from "lucide-react";
import { Button } from "@/app/_components/shadcn/button";
import {
  DrawerContent,
  DrawerDescription,
  DrawerFooter,
  DrawerHeader,
  DrawerTitle,
} from "@/app/_components/shadcn/drawer";
import type { SelectableMember } from "@/app/_features/members/api/get-members";
import { cn } from "@/lib/utils";

type Props = {
  members: SelectableMember[];
  selectedId: number | undefined;
  /** 解除したときは null */
  onSelect: (memberId: number | null) => void;
};

export const MemberPicker = ({ members, selectedId, onSelect }: Props) => (
  <DrawerContent className="pb-[env(safe-area-inset-bottom)]">
    <DrawerHeader>
      <DrawerTitle>名前を選ぶ</DrawerTitle>
      <DrawerDescription>
        この端末に保存されます。ログインは不要です。
      </DrawerDescription>
    </DrawerHeader>
    <ul className="mx-auto min-h-0 w-full max-w-3xl overflow-y-auto border-t border-gray-200">
      {members.map(({ id, name, uniformNumber }) => {
        const isSelected = id === selectedId;

        return (
          <li key={id} className="border-b border-gray-200">
            <button
              type="button"
              aria-pressed={isSelected}
              onClick={() => onSelect(id)}
              className={cn(
                "flex min-h-12 w-full items-center gap-x-3 px-4 text-left text-sm font-bold transition-colors hover:bg-gray-50 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-primary",
                isSelected && "bg-gray-100",
              )}
            >
              <span className="w-8 text-center font-(family-name:--font-roboto) text-gray-500">
                {uniformNumber}
              </span>
              <span className="min-w-0 flex-1">{name}</span>
              {isSelected && (
                <Check aria-hidden className="size-5 text-secondary" />
              )}
            </button>
          </li>
        );
      })}
    </ul>
    {selectedId !== undefined && (
      <DrawerFooter className="mx-auto w-full max-w-3xl">
        <Button
          type="button"
          variant="outline"
          size="lg"
          className="h-11"
          onClick={() => onSelect(null)}
        >
          選択を解除
        </Button>
      </DrawerFooter>
    )}
  </DrawerContent>
);
