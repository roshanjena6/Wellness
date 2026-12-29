import { percentOfDay, stripBlocks } from "@/domain/dayStrip";
import { formatClock, formatMinutes, minutesOf } from "@/domain/time";
import type { EmployeeProfile, WellnessDay } from "@/domain/types";
import styles from "./you.module.css";

const marks = [0, 3, 6, 9, 12, 15, 18, 21, 24];
const count = (total: number, noun: string) => `${total} ${noun}${total === 1 ? "" : "s"}`;

/** The saved wellness day, from its start on the left to the next start on the right. */
export function DayStrip({ profile, today, now }: { profile: EmployeeProfile; today: WellnessDay; now: number }) {
  const { shift, sleep, dayStart, foodLog, workoutLog } = profile;
  const loggedToday = (log: readonly { wellnessDay: WellnessDay }[]) =>
    log.filter((entry) => entry.wellnessDay === today).length;
  const shiftText = shift.enabled ? `Shift ${formatClock(shift.start)} to ${formatClock(shift.end)}. ` : "";
  const label =
    `Your wellness day from ${formatClock(dayStart)}. ${shiftText}` +
    `Sleep ${formatClock(sleep.from)} to ${formatClock(sleep.until)}. ` +
    `${count(loggedToday(foodLog), "food")} and ${count(loggedToday(workoutLog), "exercise")} logged. ` +
    `It is now ${formatMinutes(now)}.`;
  const blocks = (from: string, until: string, look: string | undefined, name: string) =>
    stripBlocks(from, until, dayStart).map(({ left, width }) => (
      <div key={`${name} ${left}`} className={`${styles.block} ${look ?? ""}`} style={{ left: `${left}%`, width: `${width}%` }}>
        {width > 9 && name}
      </div>
    ));
  return (
    <div className={styles.strip}>
      <div className={styles.track} role="img" aria-label={label}>
        {blocks(sleep.from, sleep.until, styles.sleep, "Sleep")}
        {shift.enabled && blocks(shift.start, shift.end, styles.shift, "Shift")}
        <span className={styles.now} style={{ left: `${percentOfDay(now, dayStart)}%` }} />
      </div>
      <div className={styles.hours} aria-hidden="true">
        {marks.map((hour) => (
          <span key={hour} style={{ left: `${(hour / 24) * 100}%` }}>
            {formatMinutes(minutesOf(dayStart) + hour * 60).replace(":00", "")}
          </span>
        ))}
      </div>
    </div>
  );
}
