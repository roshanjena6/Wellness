import { useReducedMotion } from "motion/react";
import { useEffect, useRef, useState } from "react";
import type { Id } from "@/domain/types";

/**
 * One form at the top of a page that adds something new, or edits what is chosen in the list below.
 * Give the form `key` so it starts afresh, `form` as its ref and `heading` to a heading that can take focus.
 */
export function useEditor() {
  const [{ id, turn }, setState] = useState<{ id: Id | null; turn: number }>({ id: null, turn: 0 });
  const form = useRef<HTMLFormElement>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  const reduced = useReducedMotion();
  useEffect(() => {
    if (id === null) return;
    window.scrollTo({ top: 0, behavior: reduced ? "auto" : "smooth" });
    form.current?.querySelector("input")?.focus({ preventScroll: true });
  }, [id, reduced]);
  return {
    id,
    key: turn,
    form,
    heading,
    edit: (next: Id) => {
      setState({ id: next, turn: turn + 1 });
    },
    /** Saved, cancelled or removed: back to an empty form. */
    done: () => {
      setState({ id: null, turn: turn + 1 });
      heading.current?.focus({ preventScroll: true });
    },
  };
}
