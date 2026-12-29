import { useState } from "react";
import type { Id } from "@/domain/types";

/** Which item of a list is open in a dialog, or that a new one is being added. */
export function useEditor() {
  const [open, setOpen] = useState<Id | "new" | null>(null);
  return {
    id: open,
    adding: open === "new",
    add: () => {
      setOpen("new");
    },
    edit: (id: Id) => {
      setOpen(id);
    },
    close: () => {
      setOpen(null);
    },
  };
}
