import { Button, ButtonLink } from "@/components/Button";
import { AnimatedNumber, ProgressBar, ProgressRing } from "@/components/Gauges";
import layout from "@/components/layout.module.css";
import { showError } from "@/components/messages/store";
import { Panel } from "@/components/Panel";
import { foodOn, formatEnergy, inUnit, targetGrams, totalOf } from "@/domain/nutrition";
import { setEnergyUnit } from "./service";
import type { TodayProps } from "./TodayPage";
import styles from "./today.module.css";

const macros = [
  { key: "protein", name: "Protein", colour: "chart-1" },
  { key: "carbs", name: "Carbohydrates", colour: "chart-2" },
  { key: "fat", name: "Fat", colour: "chart-3" },
] as const;

export function EnergyPanel({ profile, today }: TodayProps) {
  const { id, energyUnit: unit, target } = profile;
  const total = totalOf(foodOn(profile.foodLog, today));
  const grams = target && targetGrams(target);
  const left = target ? target.calories - total.calories : 0;
  const other = unit === "Cal" ? "kJ" : "Cal";
  return (
    <Panel span={7}>
      <div className={`${layout.between} ${styles.wrap}`}>
        <h2>Energy</h2>
        <div className={layout.row}>
          <Button
            variant="text"
            onClick={() => {
              const result = setEnergyUnit(other);
              if (!result.ok) showError(result);
            }}
          >
            Show {other}
          </Button>
          <ButtonLink to="/eat/log" variant="primary">
            Log food
          </ButtonLink>
        </div>
      </div>
      <div className={styles.energy}>
        <div className={styles.ring}>
          <ProgressRing value={total.calories} max={target?.calories ?? 0} memoryKey={`${id} energy ring`} />
          <div>
            <span className="figure figure-small">
              <AnimatedNumber value={inUnit(total.calories, unit)} memoryKey={`${id} energy ${unit}`} />
            </span>
            <span className="muted">
              {unit} {target ? `of ${inUnit(target.calories, unit).toLocaleString("en-AU")}` : "logged"}
            </span>
          </div>
        </div>
        <div className={styles.macros}>
          <p className="muted">
            {!target
              ? "Set a target to see what’s left."
              : left >= 0
                ? `${formatEnergy(left, unit)} left in your estimate for this wellness day.`
                : `${formatEnergy(-left, unit)} over your estimate.`}
          </p>
          {macros.map(({ key, name, colour }) => (
            <div key={key}>
              <div className={styles.macro}>
                <strong>
                  <i style={{ background: `var(--${colour})` }} />
                  {name}
                </strong>
                <span>
                  <AnimatedNumber value={total[key]} memoryKey={`${id} ${key}`} />
                  {grams && ` of ${grams[key]}`} g
                </span>
              </div>
              {grams && (
                <ProgressBar
                  value={total[key]}
                  max={grams[key]}
                  label={null}
                  colour={colour}
                  memoryKey={`${id} ${key} bar`}
                />
              )}
            </div>
          ))}
        </div>
      </div>
    </Panel>
  );
}
