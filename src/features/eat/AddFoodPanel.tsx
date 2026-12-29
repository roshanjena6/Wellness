import { motion } from "motion/react";
import { useEffect, useRef } from "react";
import { Button } from "@/components/Button";
import { Field, FieldRow, Select } from "@/components/Field";
import { InfoNote } from "@/components/InfoNote";
import layout from "@/components/layout.module.css";
import { showSuccess } from "@/components/messages/store";
import { Panel } from "@/components/Panel";
import { useForm } from "@/components/useForm";
import { foodCatalogue } from "@/data/seed";
import { findFoods, MEAL_TIMES } from "@/domain/food";
import { formatEnergy } from "@/domain/nutrition";
import { formatDay } from "@/domain/time";
import type { EmployeeProfile, Food, FoodEntry, Id, WellnessDay } from "@/domain/types";
import styles from "./eat.module.css";
import { logFood } from "./service";

type Open = { id: Id; focus: boolean } | null;

export function AddFoodPanel({
  profile,
  today,
  daysBack,
  search,
  onSearch,
  open,
  onOpen,
  onLogged,
}: {
  profile: EmployeeProfile;
  today: WellnessDay;
  daysBack: number;
  search: string;
  onSearch: (search: string) => void;
  /** `focus` moves to the servings, after a scan or a new food. */
  open: Open;
  onOpen: (open: Open) => void;
  onLogged: () => void;
}) {
  const searchBox = useRef<HTMLInputElement>(null);
  const foods = findFoods(search, profile.customFoods, foodCatalogue);
  return (
    <Panel span={7}>
      <h2>
        Add food <InfoNote note="foods" />
      </h2>
      <Field
        ref={searchBox}
        label="Search foods"
        hideLabel
        placeholder="Search foods"
        autoComplete="off"
        value={search}
        onChange={({ target }) => {
          onSearch(target.value);
        }}
      />
      {foods.length === 0 && <p role="status">No match. Add it as your own food below.</p>}
      <ul className={styles.list} aria-label="Foods">
        {foods.map((food) => {
          const isOpen = open?.id === food.id;
          return (
            <li key={food.id}>
              <div className={layout.between}>
                <div className={styles.foodText}>
                  <strong>{food.name}</strong> <span className="muted">{food.serving}</span>
                  <br />
                  <span className="muted small">
                    {formatEnergy(food.calories, profile.energyUnit)}. Protein {food.protein} g, carbs {food.carbs} g,
                    fat {food.fat} g. {food.source}.
                  </span>
                </div>
                <Button
                  aria-expanded={isOpen}
                  aria-label={`${isOpen ? "Close" : "Add"} ${food.name}`}
                  onClick={() => {
                    onOpen(isOpen ? null : { id: food.id, focus: false });
                  }}
                >
                  {isOpen ? "Close" : "Add"}
                </Button>
              </div>
              {isOpen && (
                <LogForm
                  food={food}
                  daysBack={daysBack}
                  focus={open.focus}
                  onLogged={(entry) => {
                    const day = entry.wellnessDay === today ? "" : ` for ${formatDay(entry.wellnessDay, false)}`;
                    showSuccess(`${food.name} logged${day}`);
                    onLogged();
                    searchBox.current?.focus({ preventScroll: true });
                  }}
                />
              )}
            </li>
          );
        })}
      </ul>
    </Panel>
  );
}

function LogForm({
  food,
  daysBack,
  focus,
  onLogged,
}: {
  food: Food;
  daysBack: number;
  focus: boolean;
  onLogged: (entry: FoodEntry) => void;
}) {
  const servings = useRef<HTMLInputElement>(null);
  useEffect(() => {
    if (focus) servings.current?.focus();
  }, [focus]);
  const { form, field } = useForm<{ entry: FoodEntry }>({
    save: (valueOf) => logFood(food.id, Number(valueOf("servings")), valueOf("meal"), daysBack),
    onSaved: ({ entry }) => {
      onLogged(entry);
    },
  });
  return (
    <motion.form className={layout.box} initial={{ opacity: 0 }} animate={{ opacity: 1 }} {...form}>
      <FieldRow>
        <Field
          ref={servings}
          label="Serves"
          type="number"
          inputMode="decimal"
          min={0.25}
          max={20}
          step={0.25}
          defaultValue={1}
          {...field("servings")}
        />
        <Select
          label="Meal"
          name="meal"
          defaultValue="Mid-shift"
          options={MEAL_TIMES.map((value) => ({ value, label: value }))}
        />
      </FieldRow>
      <Button type="submit" variant="primary">
        Log food
      </Button>
    </motion.form>
  );
}
