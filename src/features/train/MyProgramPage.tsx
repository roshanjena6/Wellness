import { motion } from "motion/react";
import { useRef, useState } from "react";
import { useShell } from "@/app/shell/useShell";
import { Button, ButtonLink } from "@/components/Button";
import { ExerciseFigure } from "@/components/ExerciseFigure";
import { Select } from "@/components/Field";
import { AnimatedNumber, ProgressBar } from "@/components/Gauges";
import layout from "@/components/layout.module.css";
import { showError, showSuccess } from "@/components/messages/store";
import { PageGrid, Panel } from "@/components/Panel";
import { Tag } from "@/components/Tags";
import { useDataStore } from "@/data/stores/dataStore";
import { exercisesOf } from "@/domain/programs";
import { addDays, formatDay, weekdayOf } from "@/domain/time";
import type { EmployeeProfile, Exercise, Id, Program, WellnessDay } from "@/domain/types";
import { EARLIER_DAYS, lastWeek, sessionsInLastWeek, startingNumbers } from "@/domain/workouts";
import { logWorkout, pauseProgram } from "./service";
import styles from "./train.module.css";
import { VideoLink } from "./VideoLink";
import { WorkoutForm } from "./WorkoutForm";

export function MyProgramPage() {
  const { profile, wellnessDay } = useShell();
  const programs = useDataStore((state) => state.data.programs);
  if (!profile || !wellnessDay) return null;
  const program = programs.find((item) => item.id === profile.programId);
  return (
    <PageGrid>
      {program ? (
        <>
          <ProgressPanel program={program} profile={profile} today={wellnessDay} />
          <SessionPanel key={program.id} program={program} profile={profile} today={wellnessDay} />
        </>
      ) : (
        <Panel>
          <h2>No program yet</h2>
          <p>Pick one that fits around your roster.</p>
          <ButtonLink to="/train/programs" variant="primary">
            Browse programs
          </ButtonLink>
        </Panel>
      )}
    </PageGrid>
  );
}

interface PartProps {
  program: Program;
  profile: EmployeeProfile;
  today: WellnessDay;
}

function ProgressPanel({ program, profile, today }: PartProps) {
  const sessions = sessionsInLastWeek(profile.workoutLog, today);
  const paused = profile.programPaused;
  return (
    <Panel span={5} dark className={styles.progress}>
      <h2>{program.title}</h2>
      <p className="muted">{program.description}</p>
      <p className={styles.sessions}>
        <span className="figure">
          <AnimatedNumber value={sessions} memoryKey={`${profile.id} sessions`} />
        </span>
      </p>
      <p className="muted">
        {sessions === 1 ? "session" : "sessions"} in the last seven days. Goal: {program.sessionsPerWeek}.
      </p>
      <ProgressBar
        value={sessions}
        max={program.sessionsPerWeek}
        label={null}
        memoryKey={`${profile.id} session goal`}
      />
      <WeekBlocks profile={profile} today={today} />
      <div className={styles.push}>
        <Button
          onClick={() => {
            const result = pauseProgram(!paused);
            if (!result.ok) showError(result);
          }}
        >
          {paused ? "Resume program" : "Pause program"}
        </Button>
      </div>
    </Panel>
  );
}

function WeekBlocks({ profile, today }: Pick<PartProps, "profile" | "today">) {
  const week = lastWeek(profile.workoutLog, today);
  const nameOf = (day: WellnessDay) => (day === today ? "today" : weekdayOf(day));
  const done = week.filter((item) => item.done).map((item) => nameOf(item.day));
  return (
    <div
      className={styles.week}
      role="img"
      aria-label={done.length ? `Workouts logged: ${done.join(", ")}` : "No workouts in the last seven days"}
    >
      {week.map((item) => (
        <div key={item.day}>
          <i className={item.done ? styles.done : ""} />
          <span>{item.day === today ? "Now" : weekdayOf(item.day).slice(0, 3)}</span>
        </div>
      ))}
    </div>
  );
}

function SessionPanel({ program, profile, today }: PartProps) {
  const exercises = useDataStore((state) => state.data.exercises);
  const [open, setOpen] = useState<Id | null>(null);
  if (profile.programPaused)
    return (
      <Panel span={7}>
        <h2>Paused</h2>
        <p>Your history is saved. Resume when you’re ready.</p>
      </Panel>
    );
  return (
    <Panel span={7}>
      <h2>This session</h2>
      <ul className={styles.session}>
        {exercisesOf(program, exercises).map((exercise) => (
          <ExerciseRow
            key={exercise.id}
            exercise={exercise}
            today={today}
            logged={profile.workoutLog.some((entry) => entry.exerciseId === exercise.id && entry.wellnessDay === today)}
            open={open === exercise.id}
            onToggle={(next) => {
              setOpen(next ? exercise.id : null);
            }}
          />
        ))}
      </ul>
    </Panel>
  );
}

const dayOptions = (today: WellnessDay) =>
  Array.from({ length: EARLIER_DAYS + 1 }, (_, back) => ({
    value: String(back),
    label:
      ["This wellness day", "Yesterday’s wellness day"][back] ?? formatDay(addDays(today, -back), false),
  }));

function ExerciseRow({
  exercise,
  today,
  logged,
  open,
  onToggle,
}: {
  exercise: Exercise;
  today: WellnessDay;
  logged: boolean;
  open: boolean;
  onToggle: (open: boolean) => void;
}) {
  const toggle = useRef<HTMLButtonElement>(null);
  const { id, name } = exercise;
  return (
    <li>
      <div className={layout.between}>
        <div>
          <h3>
            {name} {logged && <Tag highlight>Logged</Tag>}
          </h3>
          <span className="muted">{exercise.muscleGroup}</span>
        </div>
        <Button
          ref={toggle}
          aria-expanded={open}
          aria-label={`${open ? "Close" : "Open"} ${name}`}
          onClick={() => {
            onToggle(!open);
          }}
        >
          {open ? "Close" : "Open"}
        </Button>
      </div>
      {open && (
        <motion.div className={layout.box} initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
          <div className={styles.withFigure}>
            <ExerciseFigure exerciseId={id} name={name} size="large" />
            <div>
              <p>{exercise.instructions}</p>
              {exercise.safety && <p className="muted">{exercise.safety}</p>}
              <VideoLink exercise={exercise} />
            </div>
          </div>
          <WorkoutForm
            start={startingNumbers(id)}
            submit="Log exercise"
            save={(details, valueOf) => logWorkout(id, details, Number(valueOf("daysBack")))}
            onSaved={({ entry }) => {
              const day = entry.wellnessDay === today ? "" : ` for ${formatDay(entry.wellnessDay, false)}`;
              showSuccess(`${name} logged${day}`);
              onToggle(false);
              toggle.current?.focus({ preventScroll: true });
            }}
          >
            <Select label="When" name="daysBack" options={dayOptions(today)} />
          </WorkoutForm>
        </motion.div>
      )}
    </li>
  );
}
