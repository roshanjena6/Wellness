import type { Ref } from "react";
import { Button } from "@/components/Button";
import { Field, FieldRow } from "@/components/Field";
import { Panel } from "@/components/Panel";
import { useForm } from "@/components/useForm";
import type { Food } from "@/domain/types";
import { saveOwnFood } from "./service";

export function OwnFoodPanel({
  barcode,
  nameRef,
  onSaved,
}: {
  /** A code that was looked up and not found. It goes on the food they save. */
  barcode: string | null;
  nameRef: Ref<HTMLInputElement>;
  onSaved: (food: Food) => void;
}) {
  const { form, field } = useForm<{ food: Food }>({
    save: (valueOf) => {
      // An empty field is a mistake here, not zero.
      const grams = (name: string) => (valueOf(name).trim() ? Number(valueOf(name)) : Number.NaN);
      return saveOwnFood(
        {
          name: valueOf("name"),
          serving: valueOf("serving"),
          protein: grams("protein"),
          carbs: grams("carbs"),
          fat: grams("fat"),
        },
        barcode,
      );
    },
    onSaved: ({ food }, element) => {
      element.reset();
      onSaved(food);
    },
  });
  const grams = { type: "number", inputMode: "decimal", min: 0, max: 500, step: "any" } as const;
  return (
    <Panel span={7}>
      <h2>Your own food</h2>
      {barcode && <p className="muted">For barcode {barcode}.</p>}
      <form {...form}>
        <FieldRow>
          <Field ref={nameRef} label="Name" maxLength={80} autoComplete="off" {...field("name")} />
          <Field label="Serving" maxLength={40} autoComplete="off" defaultValue="1 serve" {...field("serving")} />
        </FieldRow>
        <FieldRow>
          <Field label="Protein (g)" {...grams} {...field("protein")} />
          <Field label="Carbs (g)" {...grams} {...field("carbs")} />
          <Field label="Fat (g)" {...grams} {...field("fat")} />
        </FieldRow>
        <Button type="submit">Save food</Button>
      </form>
    </Panel>
  );
}
