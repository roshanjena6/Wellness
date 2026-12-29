import { useEffect, useRef, useState } from "react";
import { useShell } from "@/app/shell/useShell";
import { Button } from "@/components/Button";
import { Field, FieldRow, Select } from "@/components/Field";
import { Item, ItemList } from "@/components/ItemList";
import layout from "@/components/layout.module.css";
import { showError, showSuccess } from "@/components/messages/store";
import { PageGrid, Panel } from "@/components/Panel";
import { useDataStore } from "@/data/stores/dataStore";
import { favouritesFirst, MEAL_TIMES, mealsOf, PLAN_NAME_LIMIT, planTotal } from "@/domain/food";
import { formatEnergy } from "@/domain/nutrition";
import type { Result } from "@/domain/result";
import type { EmployeeProfile, Id, MealPlan, PlannedMeal, Recipe } from "@/domain/types";
import styles from "./eat.module.css";
import * as service from "./service";
import { ServingsInput } from "./ServingsInput";

/** Shows what went wrong. Answers whether it worked. */
function done(result: Result, message?: string): boolean {
  if (!result.ok) showError(result);
  else if (message) showSuccess(message);
  return result.ok;
}

export function MealPlansPage() {
  const { profile } = useShell();
  const published = useDataStore((state) => state.data.mealPlans).filter((plan) => plan.published);
  const recipes = useDataStore((state) => state.data.recipes);
  const [copied, setCopied] = useState<Id | null>(null);
  if (!profile) return null;
  const { mealPlans, favouritePlanIds } = profile;
  if (!mealPlans.length && !published.length)
    return (
      <PageGrid>
        <Panel>
          <h2>No meal plans yet</h2>
          <p>Plans from your coaches will show here.</p>
        </Panel>
      </PageGrid>
    );
  return (
    <PageGrid>
      {favouritesFirst(mealPlans, favouritePlanIds).map((plan) => (
        <OwnPlan key={plan.id} plan={plan} profile={profile} recipes={recipes} justCopied={plan.id === copied} />
      ))}
      {favouritesFirst(published, favouritePlanIds).map((plan) => (
        <Panel key={plan.id} span={6}>
          <div className={styles.planTop}>
            <h2>{plan.name}</h2>
            <div className={layout.row}>
              <Favourite plan={plan} profile={profile} />
              <Button
                aria-label={`Copy and edit ${plan.name}`}
                onClick={() => {
                  const result = service.copyPlan(plan.id);
                  if (done(result, "Plan copied. You can edit it now.") && result.ok) setCopied(result.plan.id);
                }}
              >
                Copy and edit
              </Button>
            </div>
          </div>
          <PlanTotal plan={plan} profile={profile} recipes={recipes} />
          <ItemList>
            {mealsOf(plan, recipes).map(({ meal, recipe }) => (
              <Item key={meal.id} action={<LogMeal meal={meal} recipe={recipe} />}>
                <strong>{meal.when}</strong>
                <span>
                  {recipe.title}, {formatEnergy(recipe.calories * meal.servings, profile.energyUnit)}
                </span>
              </Item>
            ))}
          </ItemList>
        </Panel>
      ))}
    </PageGrid>
  );
}

interface PlanProps {
  plan: MealPlan;
  profile: EmployeeProfile;
  recipes: readonly Recipe[];
}

function PlanTotal({ plan, profile, recipes }: PlanProps) {
  const { calories, protein } = planTotal(plan, recipes);
  return (
    <p>
      {formatEnergy(calories, profile.energyUnit)} a day. Protein {Math.round(protein)} g.
    </p>
  );
}

function Favourite({ plan, profile }: Omit<PlanProps, "recipes">) {
  const saved = profile.favouritePlanIds.includes(plan.id);
  const text = saved ? "Saved" : "Save to favourites";
  return (
    <Button
      variant={saved ? "accent" : "default"}
      aria-pressed={saved}
      aria-label={`${text}: ${plan.name}`}
      onClick={() => {
        done(service.toggleFavourite(plan.id));
      }}
    >
      {text}
    </Button>
  );
}

const LogMeal = ({ meal, recipe }: { meal: PlannedMeal; recipe: Recipe }) => (
  <Button
    aria-label={`Log meal: ${recipe.title}`}
    onClick={() => {
      done(service.logRecipe(recipe.id, meal.servings, meal.when), `${recipe.title} logged`);
    }}
  >
    Log meal
  </Button>
);

function OwnPlan({ plan, profile, recipes, justCopied }: PlanProps & { justCopied: boolean }) {
  const addButton = useRef<HTMLButtonElement>(null);
  const meals = mealsOf(plan, recipes);
  return (
    <Panel>
      <div className={styles.planTop}>
        <PlanName plan={plan} focus={justCopied} />
        <div className={layout.row}>
          <Favourite plan={plan} profile={profile} />
          <Button
            variant="text"
            aria-label={`Delete plan ${plan.name}`}
            onClick={() => {
              if (done(service.deletePlan(plan.id), "Plan deleted"))
                document.querySelector<HTMLElement>("h1")?.focus({ preventScroll: true });
            }}
          >
            Delete plan
          </Button>
        </div>
      </div>
      <PlanTotal plan={plan} profile={profile} recipes={recipes} />
      {meals.length === 0 && <p>No meals in this plan yet.</p>}
      <ItemList>
        {meals.map(({ meal, recipe }) => {
          const change = (next: Partial<Omit<PlannedMeal, "id">>) => service.changeMeal(plan.id, meal.id, next);
          return (
            <Item
              key={meal.id}
              action={
                <div className={layout.row}>
                  <LogMeal meal={meal} recipe={recipe} />
                  <Button
                    variant="text"
                    aria-label={`Remove ${recipe.title}`}
                    onClick={() => {
                      if (done(service.removeMeal(plan.id, meal.id))) addButton.current?.focus({ preventScroll: true });
                    }}
                  >
                    Remove
                  </Button>
                </div>
              }
            >
              <div className={styles.mealFields}>
                <FieldRow>
                  <Select
                    label="When"
                    value={meal.when}
                    options={MEAL_TIMES.map((value) => ({ value, label: value }))}
                    onChange={({ target }) => {
                      const when = MEAL_TIMES.find((value) => value === target.value);
                      if (when) done(change({ when }));
                    }}
                  />
                  <Select
                    label="Recipe"
                    value={meal.recipeId}
                    options={recipes
                      .filter((item) => item.published || item.id === meal.recipeId)
                      .map((item) => ({ value: item.id, label: item.title }))}
                    onChange={({ target }) => {
                      done(change({ recipeId: target.value }));
                    }}
                  />
                  <ServingsInput
                    label="Serves"
                    value={meal.servings}
                    min={0.5}
                    max={6}
                    step={0.5}
                    save={(servings) => change({ servings })}
                  />
                </FieldRow>
              </div>
            </Item>
          );
        })}
      </ItemList>
      <Button
        ref={addButton}
        onClick={() => {
          done(service.addMeal(plan.id));
        }}
      >
        Add a meal
      </Button>
    </Panel>
  );
}

/** Saves when they leave the field or press Enter. */
function PlanName({ plan, focus }: { plan: MealPlan; focus: boolean }) {
  const input = useRef<HTMLInputElement>(null);
  const [typed, setTyped] = useState<string | null>(null);
  const [wrong, setWrong] = useState(false);
  useEffect(() => {
    if (focus) input.current?.focus();
  }, [focus]);
  const save = () => {
    if (typed === null) return;
    const changed = typed.trim() !== plan.name;
    const worked = !changed || done(service.renamePlan(plan.id, typed), "Plan renamed");
    setWrong(!worked);
    if (worked) setTyped(null);
  };
  return (
    <div className={styles.planName}>
      <Field
        ref={input}
        label="Plan name"
        hideLabel
        maxLength={PLAN_NAME_LIMIT}
        autoComplete="off"
        value={typed ?? plan.name}
        aria-invalid={wrong || undefined}
        onChange={({ target }) => {
          setTyped(target.value);
          setWrong(false);
        }}
        onBlur={save}
        onKeyDown={(event) => {
          if (event.key === "Enter") save();
        }}
      />
    </div>
  );
}
