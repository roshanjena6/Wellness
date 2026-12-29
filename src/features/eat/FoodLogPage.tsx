import { useRef, useState } from "react";
import { useShell } from "@/app/shell/useShell";
import { showSuccess } from "@/components/messages/store";
import { PageGrid } from "@/components/Panel";
import type { Id } from "@/domain/types";
import { AddFoodPanel } from "./AddFoodPanel";
import { BarcodePanel, type Lookup } from "./BarcodePanel";
import { DayPanel } from "./DayPanel";
import { OwnFoodPanel } from "./OwnFoodPanel";

export function FoodLogPage() {
  const { profile, wellnessDay } = useShell();
  const [search, setSearch] = useState("");
  const [open, setOpen] = useState<{ id: Id; focus: boolean } | null>(null);
  const [daysBack, setDaysBack] = useState(0);
  const [newCode, setNewCode] = useState<string | null>(null);
  const [scanNote, setScanNote] = useState("");
  const ownFoodName = useRef<HTMLInputElement>(null);
  if (!profile || !wellnessDay) return null;

  const showFood = (food: { id: Id; name: string }) => {
    setNewCode(null);
    setScanNote("");
    setSearch(food.name);
    setOpen({ id: food.id, focus: true });
  };
  const lookedUp = ({ code, food }: Lookup) => {
    if (food) {
      showFood(food);
      showSuccess(`Found ${food.name}`);
      return;
    }
    setNewCode(code);
    setScanNote(
      `Barcode ${code} isn’t in the prototype’s list. Add it under “Your own food” and it will be found next time.`,
    );
    showSuccess("New product. Add its details below.");
    ownFoodName.current?.focus();
  };

  return (
    <PageGrid>
      <AddFoodPanel
        profile={profile}
        today={wellnessDay}
        daysBack={daysBack}
        search={search}
        onSearch={setSearch}
        open={open}
        onOpen={setOpen}
        onLogged={() => {
          setOpen(null);
          setSearch("");
          setScanNote("");
        }}
      />
      <DayPanel profile={profile} today={wellnessDay} daysBack={daysBack} onDaysBack={setDaysBack} />
      <BarcodePanel note={scanNote} onNote={setScanNote} onLookup={lookedUp} />
      <OwnFoodPanel
        barcode={newCode}
        nameRef={ownFoodName}
        onSaved={(food) => {
          showFood(food);
          showSuccess(`${food.name} saved`);
        }}
      />
    </PageGrid>
  );
}
