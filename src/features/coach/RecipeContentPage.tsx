import { useState, type Ref } from "react";
import { Field, FieldRow, Select, TextArea } from "@/components/Field";
import { InfoNote } from "@/components/InfoNote";
import layout from "@/components/layout.module.css";
import { showSuccess } from "@/components/messages/store";
import { PageGrid, Panel } from "@/components/Panel";
import { useEditor } from "@/components/useEditor";
import { useForm } from "@/components/useForm";
import { useDataStore } from "@/data/stores/dataStore";
import { DIETARY_LABELS, ingredientsFrom } from "@/domain/content";
import type { Recipe } from "@/domain/types";
import styles from "./coach.module.css";
import { ContentList, FormButtons, numberIn, optionsFrom } from "./parts";
import { saveRecipe } from "./service";

const labels = [{ value: "", label: "None" }, ...optionsFrom(DIETARY_LABELS)];

export function RecipeContentPage() {
  const recipes = useDataStore((state) => state.data.recipes);
  const { id, key, form, heading, edit, done } = useEditor();
  const editing = recipes.find((item) => item.id === id) ?? null;
  return (
    <PageGrid>
      <Panel>
        <h2 ref={heading} tabIndex={-1} className={layout.landing}>
          {editing ? "Edit recipe" : "New recipe"} <InfoNote note="photos" />
        </h2>
        <RecipeForm key={key} ref={form} recipe={editing} onDone={done} />
      </Panel>
      <ContentList heading="All recipes" kind="recipes" items={recipes} onEdit={edit} />
    </PageGrid>
  );
}

function RecipeForm({ ref, recipe, onDone }: { ref: Ref<HTMLFormElement>; recipe: Recipe | null; onDone: () => void }) {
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
    <form {...form} ref={ref}>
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
      <FormButtons submit={recipe ? "Save recipe" : "Publish recipe"} onCancel={recipe && onDone} />
    </form>
  );
}
