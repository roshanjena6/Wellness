import { useState } from "react";
import { Dialog, FormActions } from "@/components/Dialog";
import { Field, FieldRow, Select, TextArea } from "@/components/Field";
import { InfoNote } from "@/components/InfoNote";
import { showSuccess } from "@/components/messages/store";
import { PageGrid } from "@/components/Panel";
import { useEditor } from "@/components/useEditor";
import { useForm } from "@/components/useForm";
import { useDataStore } from "@/data/stores/dataStore";
import { DIETARY_LABELS, ingredientsFrom } from "@/domain/content";
import type { Recipe } from "@/domain/types";
import styles from "./coach.module.css";
import { ContentList, numberIn, optionsFrom } from "./parts";
import { saveRecipe } from "./service";

const labels = [{ value: "", label: "None" }, ...optionsFrom(DIETARY_LABELS)];

export function RecipeContentPage() {
  const recipes = useDataStore((state) => state.data.recipes);
  const { id, adding, add, edit, close } = useEditor();
  const editing = recipes.find((item) => item.id === id) ?? null;
  return (
    <PageGrid>
      <ContentList
        heading="All recipes"
        kind="recipes"
        items={recipes}
        add="New recipe"
        onAdd={add}
        onEdit={edit}
      >
        <Dialog
          open={adding || !!editing}
          title={editing ? "Edit recipe" : "New recipe"}
          note={<InfoNote note="photos" />}
          onClose={close}
        >
          <RecipeForm recipe={editing} onDone={close} />
        </Dialog>
      </ContentList>
    </PageGrid>
  );
}

function RecipeForm({ recipe, onDone }: { recipe: Recipe | null; onDone: () => void }) {
  const [photo, setPhoto] = useState<File | null>(null);
  const { form, field } = useForm({
    save: (valueOf) =>
      saveRecipe(recipe?.id ?? null, {
        title: valueOf("title"),
        minutes: numberIn(valueOf("minutes")),
        serves: numberIn(valueOf("serves")),
        dietaryLabel: DIETARY_LABELS.find((label) => label === valueOf("dietaryLabel")) ?? "",
        protein: numberIn(valueOf("protein")),
        carbs: numberIn(valueOf("carbs")),
        fat: numberIn(valueOf("fat")),
        ingredients: ingredientsFrom(valueOf("ingredients")),
        method: valueOf("method"),
        photo,
      }),
    onSaved() {
      showSuccess(recipe ? "Recipe saved" : "Recipe published");
      onDone();
    },
  });
  const grams = { type: "number", min: 0, step: "any" } as const;
  return (
    <form {...form}>
      <div className={styles.fields}>
        <FieldRow>
          <Field label="Title" maxLength={80} autoComplete="off" defaultValue={recipe?.title} {...field("title")} />
          <Field label="Minutes" type="number" min={1} defaultValue={recipe?.minutes ?? 20} {...field("minutes")} />
          <Field label="Serves" type="number" min={1} defaultValue={recipe?.serves ?? 2} {...field("serves")} />
          <Select
            label="Dietary label"
            options={labels}
            defaultValue={recipe?.dietaryLabel}
            {...field("dietaryLabel")}
          />
          <Field label="Protein (g)" {...grams} defaultValue={recipe?.protein} {...field("protein")} />
          <Field label="Carbohydrates (g)" {...grams} defaultValue={recipe?.carbs} {...field("carbs")} />
          <Field label="Fat (g)" {...grams} defaultValue={recipe?.fat} {...field("fat")} />
          <Field
            label="Photo"
            type="file"
            accept="image/*"
            {...field("photo")}
            onChange={({ target }) => {
              setPhoto(target.files?.[0] ?? null);
            }}
          />
        </FieldRow>
        <TextArea
          label="Ingredients, separated by semicolons"
          rows={2}
          defaultValue={recipe?.ingredients.join("; ")}
          {...field("ingredients")}
        />
        <TextArea label="Method" rows={2} defaultValue={recipe?.method} {...field("method")} />
        <p className="muted">Energy is worked out from protein, carbohydrates and fat.</p>
      </div>
      <FormActions submit={recipe ? "Save recipe" : "Publish recipe"} />
    </form>
  );
}
