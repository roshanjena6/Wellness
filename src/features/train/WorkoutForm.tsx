import type { ReactNode } from "react";
import { Button } from "@/components/Button";
import { Field, FieldRow } from "@/components/Field";
import { useForm } from "@/components/useForm";
import type { Result } from "@/domain/result";
import { NOTES_LIMIT, type WorkoutNumbers } from "@/domain/workouts";
import type { WorkoutDetails } from "./service";

const numbers: readonly { name: keyof WorkoutNumbers; label: string; max: number; step?: number }[] = [
  { name: "sets", label: "Sets", max: 50 },
  { name: "reps", label: "Reps", max: 500 },
  { name: "weightKg", label: "Weight (kg)", max: 500, step: 0.5 },
  { name: "minutes", label: "Minutes", max: 600 },
  { name: "distanceKm", label: "Distance (km)", max: 200, step: 0.1 },
];

/** Used for logging and for editing. `children` go above the numbers and can hold more fields. */
export function WorkoutForm<Value extends object>({
  start,
  submit,
  save,
  onSaved,
  children,
}: {
  start: WorkoutNumbers & { notes?: string };
  submit: string;
  save: (details: WorkoutDetails, valueOf: (field: string) => string) => Result<Value>;
  onSaved: (value: Value) => void;
  children?: ReactNode;
}) {
  const { form, field } = useForm<Value>({
    save: (valueOf) => {
      const read = (name: keyof WorkoutNumbers) => Number(valueOf(name));
      return save(
        {
          sets: read("sets"),
          reps: read("reps"),
          weightKg: read("weightKg"),
          minutes: read("minutes"),
          distanceKm: read("distanceKm"),
          notes: valueOf("notes"),
        },
        valueOf,
      );
    },
    onSaved,
  });
  return (
    <form {...form}>
      {children}
      <FieldRow>
        {numbers.map(({ name, label, max, step = 1 }) => (
          <Field
            key={name}
            label={label}
            type="number"
            inputMode={step === 1 ? "numeric" : "decimal"}
            min={0}
            max={max}
            step={step}
            defaultValue={start[name] || ""}
            {...field(name)}
          />
        ))}
      </FieldRow>
      <Field label="Notes" maxLength={NOTES_LIMIT} defaultValue={start.notes ?? ""} autoComplete="off" {...field("notes")} />
      <p>
        <Button type="submit" variant="primary">
          {submit}
        </Button>
      </p>
    </form>
  );
}
