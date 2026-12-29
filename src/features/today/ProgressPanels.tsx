import { useState } from "react";
import { useShell } from "@/app/shell/useShell";
import { ButtonLink } from "@/components/Button";
import { AreaChartCard, BarChartCard, DonutCard } from "@/components/charts";
import { whole } from "@/components/charts/types";
import { ProgressBar } from "@/components/Gauges";
import layout from "@/components/layout.module.css";
import { Medal } from "@/components/Medal";
import { PageRow, Panel } from "@/components/Panel";
import { SegmentedButtons } from "@/components/Tabs";
import { setChartData, useChartDataStore } from "@/data/stores/chartDataStore";
import { useDataStore } from "@/data/stores/dataStore";
import { energyShares } from "@/domain/food";
import { foodOn, inUnit, totalOf } from "@/domain/nutrition";
import {
  caloriesByDay,
  challengeCompletion,
  dayAxisName,
  exercisesByDay,
  lastDays,
  latestBadge,
  setsSoFar,
} from "@/domain/progress";
import { formatDay, weekdayOf } from "@/domain/time";
import type { TodayProps } from "./TodayPage";
import styles from "./today.module.css";

const ranges = [
  { value: "7", label: "7 days" },
  { value: "14", label: "14 days" },
] as const;

export function ProgressPanels({ profile, today }: TodayProps) {
  const [range, setRange] = useState<"7" | "14">("7");
  const state = useChartDataStore((store) => store.chartData);
  const { id, energyUnit: unit, target } = profile;
  const count = Number(range);
  const days = lastDays(today, count);
  const shared = {
    state,
    onRetry: () => {
      setChartData("ok");
    },
  };
  const byDay = {
    ...shared,
    xName: count > 7 ? dayAxisName(days) : "Wellness day",
    labels: days.map((day) => (count > 7 ? String(Number(day.slice(8))) : weekdayOf(day).slice(0, 3))),
    fullLabels: days.map((day) => formatDay(day, false)),
  };

  const energy = caloriesByDay(profile.foodLog, days).map((value) => (value === null ? null : inUnit(value, unit)));
  const logged = energy.filter((value) => value !== null);
  const average = logged.reduce((sum, value) => sum + value, 0) / (logged.length || 1);
  const exercises = exercisesByDay(profile.workoutLog, days);
  const sets = setsSoFar(profile.workoutLog, days);
  const food = totalOf(foodOn(profile.foodLog, today));
  const shares = energyShares(food);
  const inEnergy = (share: number) => inUnit(share * food.calories, unit);

  return (
    <>
      <PageRow className={`${layout.between} ${styles.wrap} ${styles.progressTop}`}>
        <h2>Your progress</h2>
        <SegmentedButtons label="Date range" options={ranges} value={range} onChange={setRange} />
      </PageRow>
      <BarChartCard
        {...byDay}
        span={7}
        title="Energy against your target"
        description="Total logged each wellness day."
        yName={unit}
        series={[{ name: "Logged", colour: "chart-2", values: energy }]}
        target={target && { name: "Target", value: inUnit(target.calories, unit) }}
        axisWidth={52}
        missing="Nothing logged"
        summary={logged.length ? `Average ${whole(average)} ${unit} on days you logged.` : ""}
        emptyText="Log a meal and it will show here."
        memoryKey={`${id} energy chart ${unit}`}
      />
      <DonutCard
        {...shared}
        span={5}
        title="Where today’s energy comes from"
        description="Share from each macronutrient."
        xName="Macronutrient"
        yName={unit}
        slices={[
          { name: "Protein", colour: "chart-1", value: inEnergy(shares.protein) },
          { name: "Carbohydrates", colour: "chart-2", value: inEnergy(shares.carbs) },
          { name: "Fat", colour: "chart-3", value: inEnergy(shares.fat) },
        ]}
        middle={whole(inUnit(food.calories, unit))}
        middleName={unit}
        format={(value) => `${whole(value)} ${unit}`}
        emptyTitle="Nothing logged today"
        emptyText="Your first meal of this wellness day will show here."
        memoryKey={`${id} macros chart ${unit}`}
      />
      <BarChartCard
        {...byDay}
        span={5}
        title="Workout activity"
        description="Exercises logged each wellness day."
        yName="Exercises"
        series={[{ name: "Exercises", colour: "chart-1", values: exercises }]}
        axisWidth={30}
        summary={`${exercises.filter(Boolean).length} days with a workout.`}
        emptyText="Log an exercise from Train and it will show here."
        memoryKey={`${id} workouts chart`}
      />
      <AreaChartCard
        {...byDay}
        span={7}
        title="Sets completed"
        description={`Running total over the last ${count} days.`}
        yName="Sets"
        series={[{ name: "Total sets", colour: "chart-2", values: sets }]}
        summary={`${sets.at(-1) ?? 0} sets in total.`}
        emptyText="Your total builds as you log sets."
        memoryKey={`${id} sets chart`}
      />
      <CompletionPanel profile={profile} today={today} loading={state === "loading"} />
      {profile.widgets.badges && <LatestBadgePanel profile={profile} />}
    </>
  );
}

function CompletionPanel({ profile, today, loading }: TodayProps & { loading: boolean }) {
  const data = useDataStore((state) => state.data);
  const { company } = useShell();
  const rows = challengeCompletion(data, profile, company.id, today);
  return (
    <Panel span={profile.widgets.badges ? 8 : 12}>
      <h2>Challenge completion</h2>
      {loading ? (
        <p className="muted" role="status">
          Loading
        </p>
      ) : rows.length === 0 ? (
        <p>Join a challenge to track it here.</p>
      ) : (
        rows.map(({ id, title, done, outOf, isGoal }) => (
          <div key={id} className={styles.completion}>
            <div className={`${layout.between} ${styles.wrap}`}>
              <strong>{title}</strong>
              <span className="muted">
                {done} of {outOf} days{!isGoal && " with activity"}
              </span>
            </div>
            <ProgressBar value={done} max={outOf} label={null} memoryKey={`${profile.id} completion ${id}`} />
          </div>
        ))
      )}
      <div className={styles.viewChallenges}>
        <ButtonLink to="/challenges">View challenges</ButtonLink>
      </div>
    </Panel>
  );
}

function LatestBadgePanel({ profile }: Pick<TodayProps, "profile">) {
  const badge = latestBadge(
    useDataStore((state) => state.data.badges),
    profile.badges,
  );
  return (
    <Panel span={4} className={styles.stack}>
      <h2>Latest badge</h2>
      {badge ? (
        <div className={styles.badge}>
          <Medal icon={badge.icon} earned />
          <h3>{badge.name}</h3>
        </div>
      ) : (
        <p>Log a workout to earn your first.</p>
      )}
    </Panel>
  );
}
