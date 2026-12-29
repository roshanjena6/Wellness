import { useRef, useState, type SubmitEvent } from "react";
import type { Result } from "@/domain/result";
import { showError } from "./messages/store";

/**
 * A form whose fields keep their own text, so an error never clears what was typed.
 * On an error it shows the message, marks the field at fault and moves to it.
 */
export function useForm<Value extends object>({
  save,
  onSaved,
}: {
  save: (valueOf: (field: string) => string) => Result<Value> | Promise<Result<Value>>;
  onSaved?: (value: Value, form: HTMLFormElement) => void;
}) {
  const [invalid, setInvalid] = useState<string | null>(null);
  const busy = useRef(false);

  const onSubmit = (event: SubmitEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (busy.current) return;
    busy.current = true;
    const form = event.currentTarget;
    const values = new FormData(form);
    const valueOf = (field: string) => {
      const value = values.get(field);
      return typeof value === "string" ? value : "";
    };
    void Promise.resolve(save(valueOf))
      .then((result) => {
        if (result.ok) {
          setInvalid(null);
          onSaved?.(result, form);
          return;
        }
        showError(result);
        setInvalid(result.field ?? null);
        const field = result.field === undefined ? null : form.elements.namedItem(result.field);
        if (field instanceof HTMLElement) field.focus();
      })
      .finally(() => {
        busy.current = false;
      });
  };

  return {
    form: { onSubmit, noValidate: true },
    /** Spread on each field. The name matches `field` in the service's answer. */
    field: (name: string) => ({
      name,
      "aria-invalid": invalid === name || undefined,
      onInput: () => {
        if (invalid === name) setInvalid(null);
      },
    }),
  };
}
