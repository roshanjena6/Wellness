import { useState } from "react";
import { Field } from "@/components/Field";
import { showError } from "@/components/messages/store";
import type { Result } from "@/domain/result";

/**
 * Saves each time it holds a number that is allowed, so totals follow at once.
 * Anything else stays as typed, and is explained when they leave the field or press Enter.
 */
export function ServingsInput({
  label,
  hideLabel = false,
  value,
  min,
  max,
  step,
  save,
}: {
  label: string;
  hideLabel?: boolean;
  value: number;
  min: number;
  max: number;
  step: number;
  save: (servings: number) => Result;
}) {
  const [typed, setTyped] = useState<string | null>(null);
  const [wrong, setWrong] = useState(false);
  const finish = () => {
    if (typed === null) return;
    const result = save(Number(typed));
    setWrong(!result.ok);
    if (result.ok) setTyped(null);
    else showError(result);
  };
  return (
    <Field
      label={label}
      hideLabel={hideLabel}
      type="number"
      inputMode="decimal"
      min={min}
      max={max}
      step={step}
      value={typed ?? String(value)}
      aria-invalid={wrong || undefined}
      onChange={({ target }) => {
        setTyped(target.value);
        if (save(Number(target.value)).ok) setWrong(false);
      }}
      onBlur={finish}
      onKeyDown={(event) => {
        if (event.key === "Enter") finish();
      }}
    />
  );
}
