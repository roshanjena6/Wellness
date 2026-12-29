import type { Ref } from "react";
import { Field, FieldRow, Select } from "@/components/Field";
import layout from "@/components/layout.module.css";
import { showSuccess } from "@/components/messages/store";
import { PageGrid, Panel } from "@/components/Panel";
import { useEditor } from "@/components/useEditor";
import { useForm } from "@/components/useForm";
import { useDataStore } from "@/data/stores/dataStore";
import { recipesFor, STARTING_MEALS } from "@/domain/content";
import { MEAL_TIMES, PLAN_NAME_LIMIT } from "@/domain/food";
import type { MealPlan, Recipe } from "@/domain/types";
import styles from "./coach.module.css";
import { chosen, ContentList, FormButtons, numberIn, optionsFrom } from "./parts";
import { saveMealPlan } from "./service";

export function MealPlanContentPage() {
  const plans = useDataStore((state) => state.data.mealPlans);
  const recipes = useDataStore((state) => state.data.recipes);
  const { id, key, form, heading, edit, done } = useEditor();
  const editing = plans.find((item) => item.id === id) ?? null;
  return (
    <PageGrid>
      <Panel>
        <h2 ref={heading} tabIndex={-1} className={layout.landing}>
          {editing ? "Edit meal plan" : "New meal plan"}
        </h2>
        <MealPlanForm key={key} ref={form} plan={editing} recipes={recipes} onDone={done} />
      </Panel>
      <ContentList
        heading="All meal plans"
        kind="mealPlans"
        items={plans.map((plan) => ({ ...plan, title: plan.name }))}
        onEdit={edit}
      />
    </PageGrid>
  );
}

function MealPlanForm({
  ref,
  plan,
  recipes,
  onDone,
}: {
  ref: Ref<HTMLFormElement>;
  plan: MealPlan | null;
  recipes: readonly Recipe[];
  onDone: () => void;
}) {
  const meals = plan?.meals ?? STARTING_MEALS;
  const options = recipesFor(plan, recipes).map(({ id, title }) => ({ value: id, label: title }));
  const { form, field } = useForm({
    save: (valueOf) =>
      saveMealPlan(plan?.id ?? null, {
        name: valueOf("name"),
        meals: meals.map((meal, index) => ({
          when: chosen(MEAL_TIMES, valueOf(`when${index}`), meal.when),
          recipeId: valueOf(`recipe${index}`),
          servings: numberIn(valueOf(`servings${index}`)),
        })),
      }),
    onSaved() {
      showSuccess(plan ? "Meal plan saved" : "Meal plan published");
      onDone();
    },
  });
  return (
    <form {...form} ref={ref}>
      <div className={styles.fields}>
        <div className={styles.name}>
          <Field
            label="Name"
            maxLength={PLAN_NAME_LIMIT}
            autoComplete="off"
            defaultValue={plan?.name}
            {...field("name")}
          />
        </div>
        {meals.map((meal, index) => (
          <div key={index} role="group" aria-label={`Meal ${index + 1}`}>
            <FieldRow>
              <Select label="When" options={optionsFrom(MEAL_TIMES)} defaultValue={meal.when} {...field(`when${index}`)} />
              <Select label="Recipe" options={options} defaultValue={meal.recipeId} {...field(`recipe${index}`)} />
              <Field
                label="Serves"
                type="number"
                min={0.5}
                max={6}
                step={0.5}
                defaultValue={meal.servings}
                {...field(`servings${index}`)}
              />
            </FieldRow>
          </div>
        ))}
      </div>
      <FormButtons submit={plan ? "Save meal plan" : "Publish meal plan"} onCancel={plan && onDone} />
    </form>
  );
}
