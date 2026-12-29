import { useState } from "react";
import { useShell } from "@/app/shell/useShell";
import { Button } from "@/components/Button";
import { Field, FieldRow, Select, type SelectOption } from "@/components/Field";
import { showError, showSuccess } from "@/components/messages/store";
import { PageGrid, Panel } from "@/components/Panel";
import { carbsPct, estimateEnergy, formatEnergy } from "@/domain/nutrition";
import type { CalculatorInput, EmployeeProfile } from "@/domain/types";
import styles from "./eat.module.css";
import { saveCalculator, saveTarget } from "./service";

const formulas = [
  { value: "midpoint", label: "Midpoint" },
  { value: "female", label: "Female" },
  { value: "male", label: "Male" },
] as const;
const activities = [
  { value: 1.2, label: "Mostly sitting" },
  { value: 1.375, label: "Lightly active" },
  { value: 1.55, label: "On my feet a lot" },
  { value: 1.725, label: "Heavy physical work" },
] as const;
const goals = [
  { value: 0.9, label: "Lose slowly" },
  { value: 1, label: "Maintain" },
  { value: 1.1, label: "Gain slowly" },
] as const;

export function TargetsPage() {
  const { profile } = useShell();
  return profile && <Targets profile={profile} />;
}

function Targets({ profile }: { profile: EmployeeProfile }) {
  // Numbers stay as typed, so a half-typed one is never replaced.
  const [typed, setTyped] = useState(() => ({
    age: String(profile.calculator.age),
    heightCm: String(profile.calculator.heightCm),
    weightKg: String(profile.calculator.weightKg),
  }));
  const [choices, setChoices] = useState(() => {
    const { formula, activity, goal } = profile.calculator;
    return { formula, activity, goal };
  });
  const [split, setSplit] = useState({
    proteinPct: profile.target?.proteinPct ?? 25,
    fatPct: profile.target?.fatPct ?? 30,
  });
  const inputFrom = (numbers: typeof typed, chosen: typeof choices): CalculatorInput => ({
    age: Number(numbers.age),
    heightCm: Number(numbers.heightCm),
    weightKg: Number(numbers.weightKg),
    ...chosen,
  });
  const input = inputFrom(typed, choices);
  const estimate = estimateEnergy(input);

  const changeNumber = (change: Partial<typeof typed>) => {
    const next = { ...typed, ...change };
    setTyped(next);
    saveCalculator(inputFrom(next, choices)); // Outside the limits nothing is saved, and the page says why.
  };
  const changeChoice = (change: Partial<typeof choices>) => {
    const next = { ...choices, ...change };
    setChoices(next);
    saveCalculator(inputFrom(typed, next));
  };
  const numberField = (key: keyof typeof typed, label: string, min: number, max: number) => {
    const value = Number(typed[key]);
    return (
      <Field
        label={label}
        type="number"
        inputMode="decimal"
        min={min}
        max={max}
        step="any"
        value={typed[key]}
        aria-invalid={value < min || value > max || undefined}
        onChange={({ target }) => {
          changeNumber({ [key]: target.value });
        }}
      />
    );
  };
  const energy = (calories: number) => formatEnergy(calories, profile.energyUnit);

  return (
    <PageGrid>
      <Panel>
        <h2>Estimate your needs</h2>
        <p>
          These are estimates, not medical advice. If you’re pregnant, have a health condition or have a history of
          disordered eating, talk to your GP or a dietitian instead.
        </p>
        <FieldRow>
          {numberField("age", "Age", 18, 90)}
          {numberField("heightCm", "Height (cm)", 130, 220)}
          {numberField("weightKg", "Weight (kg)", 35, 250)}
          <Choice
            label="Formula"
            options={formulas}
            value={choices.formula}
            onChange={(formula) => {
              changeChoice({ formula });
            }}
          />
          <Choice
            label="Activity"
            options={activities}
            value={choices.activity}
            onChange={(activity) => {
              changeChoice({ activity });
            }}
          />
          <Choice
            label="Goal"
            options={goals}
            value={choices.goal}
            onChange={(goal) => {
              changeChoice({ goal });
            }}
          />
        </FieldRow>
        <div aria-live="polite">
          {estimate.ok ? (
            <table className={styles.results}>
              <tbody>
                <tr>
                  <td>At rest</td>
                  <td>{energy(estimate.resting)}</td>
                </tr>
                <tr>
                  <td>With your activity</td>
                  <td>{energy(estimate.withActivity)}</td>
                </tr>
                <tr>
                  <th scope="row">Suggested target</th>
                  <td>{energy(estimate.target)}</td>
                </tr>
              </tbody>
            </table>
          ) : (
            <p className={styles.outside}>{estimate.message}</p>
          )}
        </div>
      </Panel>
      <Panel>
        <h2>Balance</h2>
        <div className={styles.sliders}>
          <Slider
            label="Protein"
            min={15}
            max={35}
            value={split.proteinPct}
            onChange={(proteinPct) => {
              setSplit({ ...split, proteinPct });
            }}
          />
          <Slider
            label="Fat"
            min={20}
            max={35}
            value={split.fatPct}
            onChange={(fatPct) => {
              setSplit({ ...split, fatPct });
            }}
          />
        </div>
        <p>Carbohydrates make up the other {carbsPct(split)}%.</p>
        <Button
          variant="primary"
          disabled={!estimate.ok}
          onClick={() => {
            const result = saveTarget(input, split);
            if (result.ok) showSuccess("Target saved");
            else showError(result);
          }}
        >
          Save as my target
        </Button>
        <p className="muted">
          Resting energy uses the Mifflin-St Jeor equation: 10 × weight + 6.25 × height − 5 × age, plus 5 (male), minus
          161 (female) or minus 78 (midpoint). The target never goes below resting energy.
        </p>
      </Panel>
    </PageGrid>
  );
}

function Choice<Value extends string | number>({
  label,
  options,
  value,
  onChange,
}: {
  label: string;
  options: readonly { value: Value; label: string }[];
  value: Value;
  onChange: (value: Value) => void;
}) {
  const shown: SelectOption[] = options.map((option) => ({ value: String(option.value), label: option.label }));
  return (
    <Select
      label={label}
      options={shown}
      value={String(value)}
      onChange={({ target }) => {
        const chosen = options.find((option) => String(option.value) === target.value);
        if (chosen) onChange(chosen.value);
      }}
    />
  );
}

const Slider = ({
  label,
  min,
  max,
  value,
  onChange,
}: {
  label: string;
  min: number;
  max: number;
  value: number;
  onChange: (value: number) => void;
}) => (
  <label className={styles.slider}>
    {label}: {value}%
    <input
      type="range"
      aria-label={label}
      aria-valuetext={`${value}%`}
      min={min}
      max={max}
      value={value}
      onChange={({ target }) => {
        onChange(Number(target.value));
      }}
    />
  </label>
);
