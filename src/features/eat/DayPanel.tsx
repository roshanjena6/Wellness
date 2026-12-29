import { useEffect, useRef } from "react";
import { Button } from "@/components/Button";
import { AnimatedNumber, ProgressBar } from "@/components/Gauges";
import { Icon } from "@/components/Icon";
import { Item, ItemList } from "@/components/ItemList";
import layout from "@/components/layout.module.css";
import { showError, showSuccess } from "@/components/messages/store";
import { Panel } from "@/components/Panel";
import { FOOD_DAYS_BACK } from "@/domain/food";
import { foodOn, formatEnergy, totalOf } from "@/domain/nutrition";
import { addDays, formatDay, formatMinutes, toLocalTime } from "@/domain/time";
import type { EmployeeProfile, WellnessDay } from "@/domain/types";
import { newestFirst } from "@/domain/workouts";
import styles from "./eat.module.css";
import { changeServings, deleteFood } from "./service";
import { ServingsInput } from "./ServingsInput";

/** What was logged on one wellness day. New food goes on the day shown here. */
export function DayPanel({
  profile,
  today,
  daysBack,
  onDaysBack,
}: {
  profile: EmployeeProfile;
  today: WellnessDay;
  daysBack: number;
  onDaysBack: (daysBack: number) => void;
}) {
  const heading = useRef<HTMLHeadingElement>(null);
  const { id, energyUnit, target, timeZone } = profile;
  const day = addDays(today, -daysBack);
  const entries = newestFirst(foodOn(profile.foodLog, day));
  const { calories } = totalOf(entries);
  const list = useRef<HTMLDivElement>(null);
  const newest = entries[0]?.id;
  // New food goes on top, so the list goes back up to show it.
  useEffect(() => {
    list.current?.scrollTo({ top: 0 });
  }, [newest, day]);
  const energy = (value: number) => formatEnergy(value, energyUnit);
  const arrow = (label: string, change: number, disabled: boolean) => (
    <Button
      className={styles.arrow}
      aria-label={label}
      disabled={disabled}
      onClick={() => {
        onDaysBack(daysBack + change);
      }}
    >
      <Icon name="chev" className={(change > 0 ? styles.left : styles.right) ?? ""} />
    </Button>
  );
  return (
    <Panel span={5}>
      <div className={layout.between}>
        {arrow("Earlier day", 1, daysBack >= FOOD_DAYS_BACK)}
        <h2 ref={heading} tabIndex={-1} aria-live="polite" className={`${layout.landing} ${styles.day}`}>
          {daysBack ? formatDay(day, false) : "This wellness day"}
        </h2>
        {arrow("Later day", -1, daysBack === 0)}
      </div>
      <p className={styles.dayTotal}>
        <span className="figure figure-small">
          <AnimatedNumber value={calories} memoryKey={`${id} food ${energyUnit}`} format={energy} />
        </span>
      </p>
      <p className="muted">{target ? `of ${energy(target.calories)}` : "logged"}</p>
      {target && <ProgressBar value={calories} max={target.calories} label={null} memoryKey={`${id} food target`} />}
      {entries.length === 0 && <p>Nothing logged. Add food and it goes on this day.</p>}
      {entries.length > 0 && (
        <div ref={list} className={styles.dayList} role="region" aria-label="Logged food" tabIndex={0}>
          <ItemList key={day}>
            {entries.map((entry) => (
              <Item
                key={entry.id}
                action={
                  <div className={styles.entryActions}>
                    <div className={styles.servings}>
                      <ServingsInput
                        label={`Serves of ${entry.name}`}
                        hideLabel
                        value={entry.servings}
                        min={0.25}
                        max={20}
                        step={0.25}
                        save={(servings) => changeServings(entry.id, servings)}
                      />
                    </div>
                    <Button
                      variant="text"
                      aria-label={`Delete ${entry.name}`}
                      onClick={() => {
                        const result = deleteFood(entry.id);
                        if (!result.ok) {
                          showError(result);
                          return;
                        }
                        showSuccess("Food deleted");
                        heading.current?.focus({ preventScroll: true });
                      }}
                    >
                      Delete
                    </Button>
                  </div>
                }
              >
                <strong>{entry.name}</strong>
                <span className="muted small">
                  {energy(entry.calories * entry.servings)}. {entry.meal}
                  {daysBack === 0 && `, ${formatMinutes(toLocalTime(entry.loggedAt, timeZone).minuteOfDay)}`}
                </span>
              </Item>
            ))}
          </ItemList>
        </div>
      )}
    </Panel>
  );
}
